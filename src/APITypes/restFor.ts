import { REST } from '@discordjs/rest';

const clients = new Map<string, REST>();

export const restFor = (token: string): REST => {
 const bare = token.replace('Bot ', '');
 const known = clients.get(bare);
 if (known) return known;

 const rest = new REST({
  api: `http://${process.argv.includes('--local') ? 'localhost' : 'nirn'}:8080/api`,
 }).setToken(bare);
 clients.set(bare, rest);
 return rest;
};
