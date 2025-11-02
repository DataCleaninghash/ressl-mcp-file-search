#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ErrorCode,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import * as fs from 'fs/promises';
import * as path from 'path';

interface SearchOptions {
  caseSensitive?: boolean;
  includeLineNumbers?: boolean;
  maxResults?: number;
}

interface SearchResult {
  file: string;
  lineNumber: number;
  line: string;
  match: string;
}

class FileSearchServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: 'ressl-file-search-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
  }

  private setupHandlers(): void {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'search_in_file',
          description: 'Search for a keyword within a single file. Returns all matching lines with context.',
          inputSchema: {
            type: 'object',
            properties: {
              filePath: {
                type: 'string',
                description: 'Path to the file to search within',
              },
              keyword: {
                type: 'string',
                description: 'The keyword or pattern to search for',
              },
              caseSensitive: {
                type: 'boolean',
                description: 'Whether the search should be case-sensitive (default: false)',
                default: false,
              },
              includeLineNumbers: {
                type: 'boolean',
                description: 'Whether to include line numbers in results (default: true)',
                default: true,
              },
              maxResults: {
                type: 'number',
                description: 'Maximum number of results to return (default: 100)',
                default: 100,
              },
            },
            required: ['filePath', 'keyword'],
          },
        },
        {
          name: 'search_in_directory',
          description: 'Search for a keyword across all files in a directory recursively. Returns results from all matching files.',
          inputSchema: {
            type: 'object',
            properties: {
              directoryPath: {
                type: 'string',
                description: 'Path to the directory to search within',
              },
              keyword: {
                type: 'string',
                description: 'The keyword or pattern to search for',
              },
              fileExtensions: {
                type: 'array',
                items: {
                  type: 'string',
                },
                description: 'Optional array of file extensions to filter by (e.g., ["ts", "js", "json"])',
              },
              caseSensitive: {
                type: 'boolean',
                description: 'Whether the search should be case-sensitive (default: false)',
                default: false,
              },
              includeLineNumbers: {
                type: 'boolean',
                description: 'Whether to include line numbers in results (default: true)',
                default: true,
              },
              maxResults: {
                type: 'number',
                description: 'Maximum number of results to return (default: 500)',
                default: 500,
              },
            },
            required: ['directoryPath', 'keyword'],
          },
        },
        {
          name: 'get_file_info',
          description: 'Get detailed information about a file including size, modification date, and line count.',
          inputSchema: {
            type: 'object',
            properties: {
              filePath: {
                type: 'string',
                description: 'Path to the file to analyze',
              },
            },
            required: ['filePath'],
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'search_in_file':
            return await this.searchInFile(args);
          case 'search_in_directory':
            return await this.searchInDirectory(args);
          case 'get_file_info':
            return await this.getFileInfo(args);
          default:
            throw new McpError(
              ErrorCode.MethodNotFound,
              `Unknown tool: ${name}`
            );
        }
      } catch (error) {
        if (error instanceof McpError) {
          throw error;
        }
        throw new McpError(
          ErrorCode.InternalError,
          `Tool execution failed: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    });
  }

  private async searchInFile(args: any): Promise<{ content: Array<{ type: string; text: string }> }> {
    const { filePath, keyword, caseSensitive = false, includeLineNumbers = true, maxResults = 100 } = args;

    if (!filePath || !keyword) {
      throw new McpError(ErrorCode.InvalidParams, 'filePath and keyword are required');
    }

    const resolvedPath = path.resolve(filePath);
    
    try {
      const stats = await fs.stat(resolvedPath);
      if (!stats.isFile()) {
        throw new McpError(ErrorCode.InvalidParams, 'Path must point to a file');
      }
    } catch (error) {
      if ((error as any).code === 'ENOENT') {
        throw new McpError(ErrorCode.InvalidParams, `File not found: ${filePath}`);
      }
      throw error;
    }

    const content = await fs.readFile(resolvedPath, 'utf-8');
    const lines = content.split('\n');
    const regex = new RegExp(
      keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      caseSensitive ? 'g' : 'gi'
    );

    const results: SearchResult[] = [];
    
    for (let i = 0; i < lines.length && results.length < maxResults; i++) {
      const matches = lines[i].matchAll(regex);
      for (const match of matches) {
        results.push({
          file: filePath,
          lineNumber: i + 1,
          line: lines[i],
          match: match[0],
        });
      }
    }

    const output = this.formatSearchResults(results, includeLineNumbers, keyword);
    
    return {
      content: [
        {
          type: 'text',
          text: output,
        },
      ],
    };
  }

  private async searchInDirectory(args: any): Promise<{ content: Array<{ type: string; text: string }> }> {
    const { directoryPath, keyword, fileExtensions, caseSensitive = false, includeLineNumbers = true, maxResults = 500 } = args;

    if (!directoryPath || !keyword) {
      throw new McpError(ErrorCode.InvalidParams, 'directoryPath and keyword are required');
    }

    const resolvedPath = path.resolve(directoryPath);
    
    try {
      const stats = await fs.stat(resolvedPath);
      if (!stats.isDirectory()) {
        throw new McpError(ErrorCode.InvalidParams, 'Path must point to a directory');
      }
    } catch (error) {
      if ((error as any).code === 'ENOENT') {
        throw new McpError(ErrorCode.InvalidParams, `Directory not found: ${directoryPath}`);
      }
      throw error;
    }

    const results: SearchResult[] = [];
    const regex = new RegExp(
      keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      caseSensitive ? 'g' : 'gi'
    );

    const extensionSet = fileExtensions ? new Set(fileExtensions.map((ext: string) => ext.toLowerCase())) : null;

    const searchDirectory = async (dir: string): Promise<void> => {
      if (results.length >= maxResults) return;

      const entries = await fs.readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        if (results.length >= maxResults) break;

        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
          await searchDirectory(fullPath);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).slice(1).toLowerCase();
          
          if (!extensionSet || extensionSet.has(ext)) {
            try {
              const content = await fs.readFile(fullPath, 'utf-8');
              const lines = content.split('\n');

              for (let i = 0; i < lines.length && results.length < maxResults; i++) {
                const matches = lines[i].matchAll(regex);
                for (const match of matches) {
                  results.push({
                    file: fullPath,
                    lineNumber: i + 1,
                    line: lines[i],
                    match: match[0],
                  });
                }
              }
            } catch (error) {
              // Skip files that can't be read
              continue;
            }
          }
        }
      }
    };

    await searchDirectory(resolvedPath);

    const output = this.formatSearchResults(results, includeLineNumbers, keyword);
    
    return {
      content: [
        {
          type: 'text',
          text: output,
        },
      ],
    };
  }

  private async getFileInfo(args: any): Promise<{ content: Array<{ type: string; text: string }> }> {
    const { filePath } = args;

    if (!filePath) {
      throw new McpError(ErrorCode.InvalidParams, 'filePath is required');
    }

    const resolvedPath = path.resolve(filePath);
    
    let stats;
    try {
      stats = await fs.stat(resolvedPath);
      if (!stats.isFile()) {
        throw new McpError(ErrorCode.InvalidParams, 'Path must point to a file');
      }
    } catch (error) {
      if ((error as any).code === 'ENOENT') {
        throw new McpError(ErrorCode.InvalidParams, `File not found: ${filePath}`);
      }
      throw error;
    }

    const content = await fs.readFile(resolvedPath, 'utf-8');
    const lineCount = content.split('\n').length;
    const sizeKB = (stats.size / 1024).toFixed(2);

    const info = {
      file: filePath,
      size: `${sizeKB} KB (${stats.size} bytes)`,
      lines: lineCount,
      modified: stats.mtime.toISOString(),
      extension: path.extname(filePath) || 'none',
    };

    const output = `File Information:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
File Path:    ${info.file}
Size:         ${info.size}
Lines:        ${info.lines}
Extension:    ${info.extension}
Modified:     ${info.modified}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

    return {
      content: [
        {
          type: 'text',
          text: output,
        },
      ],
    };
  }

  private formatSearchResults(results: SearchResult[], includeLineNumbers: boolean, keyword: string): string {
    if (results.length === 0) {
      return `No matches found for "${keyword}"`;
    }

    const fileGroups = new Map<string, SearchResult[]>();
    
    for (const result of results) {
      const fileName = result.file;
      if (!fileGroups.has(fileName)) {
        fileGroups.set(fileName, []);
      }
      fileGroups.get(fileName)!.push(result);
    }

    let output = `Found ${results.length} match${results.length === 1 ? '' : 'es'} for "${keyword}":\n\n`;
    
    for (const [file, fileResults] of fileGroups.entries()) {
      output += `📄 ${file} (${fileResults.length} match${fileResults.length === 1 ? '' : 'es'})\n`;
      output += '─'.repeat(80) + '\n';
      
      for (const result of fileResults) {
        if (includeLineNumbers) {
          output += `  Line ${result.lineNumber.toString().padStart(4, ' ')}: ${result.line.trim()}\n`;
        } else {
          output += `  ${result.line.trim()}\n`;
        }
      }
      output += '\n';
    }

    return output.trim();
  }

  public async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    
    console.error('Ressl File Search MCP Server running on stdio');
  }
}

const server = new FileSearchServer();
server.run().catch(console.error);
