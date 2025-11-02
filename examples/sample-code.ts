interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

class UserManager {
  private users: User[] = [];

  constructor() {
    this.loadUsers();
  }

  async loadUsers(): Promise<void> {
    try {
      const response = await fetch('/api/users');
      this.users = await response.json();
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  }

  findUserById(id: number): User | undefined {
    return this.users.find(user => user.id === id);
  }

  searchUsers(query: string): User[] {
    const lowerQuery = query.toLowerCase();
    return this.users.filter(user => 
      user.name.toLowerCase().includes(lowerQuery) ||
      user.email.toLowerCase().includes(lowerQuery) ||
      user.role.toLowerCase().includes(lowerQuery)
    );
  }

  addUser(user: User): void {
    this.users.push(user);
    this.saveUsers();
  }

  updateUser(id: number, updates: Partial<User>): boolean {
    const index = this.users.findIndex(user => user.id === id);
    if (index !== -1) {
      this.users[index] = { ...this.users[index], ...updates };
      this.saveUsers();
      return true;
    }
    return false;
  }

  deleteUser(id: number): boolean {
    const index = this.users.findIndex(user => user.id === id);
    if (index !== -1) {
      this.users.splice(index, 1);
      this.saveUsers();
      return true;
    }
    return false;
  }

  private async saveUsers(): Promise<void> {
    try {
      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.users),
      });
    } catch (error) {
      console.error('Failed to save users:', error);
    }
  }

  getUserCount(): number {
    return this.users.length;
  }

  getUsersByRole(role: string): User[] {
    return this.users.filter(user => user.role === role);
  }
}

export default UserManager;
