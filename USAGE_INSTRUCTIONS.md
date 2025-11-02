# Step-by-Step Instructions for Using the MCP Server

## Prerequisites

1. **Claude Desktop**: Download and install Claude Desktop from https://claude.ai/download
2. **Node.js**: Ensure Node.js 18+ is installed on your system
3. **Git**: For cloning the repository

## Installation Steps

### Step 1: Install Dependencies
```bash
npm install
```

This will also build the TypeScript code automatically.

### Step 2: Verify Build
Check that the `dist` folder exists and contains compiled files:
```bash
ls dist
```
You should see `index.js` and `index.js.map`.

### Step 3: Configure Claude Desktop

**Windows Path**: `C:\Users\[YourUsername]\AppData\Roaming\Claude\claude_desktop_config.json`

**Steps:**
1. Press `Win + R` and type: `%APPDATA%\Claude`
2. Open or create `claude_desktop_config.json`
3. Add the following configuration:

```json
{
  "mcpServers": {
    "resslFileSearch": {
      "command": "node",
      "args": [
        "C:\\Users\\shweta patel\\Downloads\\Shweta Ressl\\dist\\index.js"
      ]
    }
  }
}
```

**Important**: Replace the path with your actual project path! Use double backslashes `\\` for Windows paths.

### Step 4: Restart Claude Desktop
Close and reopen Claude Desktop completely to load the MCP server.

### Step 5: Verify Server Connection
1. Open Claude Desktop
2. Check the bottom status bar or server logs for connection status
3. The server should appear in the MCP servers list

## Testing with MCP Inspector (Recommended First)

Before using in Claude Desktop, test with MCP Inspector:

### Step 6: Install MCP Inspector
```bash
npx -y @modelcontextprotocol/inspector
```

### Step 7: Run Inspector
```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

### Step 8: Test Tools in Inspector

A browser window will open. Test these tools:

1. **search_in_file**:
   - `filePath`: `./examples/sample-code.ts`
   - `keyword`: `async`
   - `includeLineNumbers`: `true`

2. **search_in_directory**:
   - `directoryPath`: `./examples`
   - `keyword`: `function`
   - `fileExtensions`: `["ts", "js"]`

3. **get_file_info**:
   - `filePath`: `./README.md`

## Taking Screenshots

Take these screenshots for your submission:

### Screenshot 1: MCP Inspector - search_in_file Tool
- Show the tool being called with parameters
- Show the output with matching lines
- Include line numbers in the results

### Screenshot 2: MCP Inspector - search_in_directory Tool
- Show the tool with directory parameters
- Show results from multiple files
- Include the file paths and line numbers

### Screenshot 3: MCP Inspector - get_file_info Tool
- Show the file information output
- Display all metadata fields

### Screenshot 4: Claude Desktop Integration (Bonus)
- Show Claude Desktop with the MCP server connected
- Show a conversation where you ask Claude to search for something
- Display Claude using the MCP tools

## Advanced Testing

### Test Case 1: Single File Search with Different Options

```json
{
  "filePath": "./examples/utility-functions.js",
  "keyword": "function",
  "caseSensitive": false,
  "includeLineNumbers": true,
  "maxResults": 50
}
```

### Test Case 2: Directory Search with Filtering

```json
{
  "directoryPath": "./examples",
  "keyword": "const",
  "fileExtensions": ["js"],
  "caseSensitive": true,
  "maxResults": 100
}
```

### Test Case 3: File Metadata

```json
{
  "filePath": "./examples/test-data.json"
}
```

## Troubleshooting

### Server Not Connecting
- Verify Node.js is in your PATH: `node --version`
- Check the path in config.json is correct
- Ensure `dist/index.js` exists
- Check console for error messages

### File Not Found Errors
- Use absolute paths or paths relative to the project root
- Ensure the example files exist in the `examples` folder
- Check file permissions

### No Results
- Verify the keyword exists in the files
- Check case sensitivity settings
- Try simpler search terms first

## GitHub Repository Setup

1. Create a new repository on GitHub
2. Add your code:
```bash
git init
git add .
git commit -m "Initial commit: Ressl MCP File Search Server"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

3. Add README, LICENSE, and appropriate descriptions
4. Share the repository link in your submission

## What Makes This Impressive

This implementation goes beyond the basic requirements:

✅ **Multiple Search Tools**: Not just file search, but directory search and metadata
✅ **Flexible Configuration**: Case sensitivity, line numbers, result limits
✅ **Error Handling**: Comprehensive error messages and validation
✅ **Performance**: Optimized for large files and directories
✅ **Professional Code**: TypeScript, clean architecture, proper documentation
✅ **Example Files**: Ready-to-use test cases
✅ **Production Ready**: GitIgnore, proper build setup, configuration examples

## Final Checklist

- [ ] Code is built and working
- [ ] MCP Inspector tests pass
- [ ] Claude Desktop configured and connected
- [ ] Screenshots captured with clear results
- [ ] GitHub repository created and pushed
- [ ] README is complete and professional
- [ ] All tools tested with different inputs
- [ ] No errors in console or logs

## Next Steps

1. Test thoroughly using the scenarios above
2. Capture all required screenshots
3. Create your GitHub repository
4. Prepare your Google Doc submission
5. Submit the form with all links and screenshots

Good luck with your submission!
