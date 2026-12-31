import { DefaultRestOptions, REST, type ResponseLike } from '@discordjs/rest';

export interface DiscordRequest {
 token: string;
 method: string;
 url: string;
}

export type RequestWrapper = (
 request: DiscordRequest,
 send: () => Promise<ResponseLike>,
) => Promise<ResponseLike>;

const clients = new Map<string, REST>();
let wrapper: RequestWrapper = (_, send) => send();

export const wrapRequests = (next: RequestWrapper) => {
 wrapper = next;
};

export const restFor = (token: string): REST => {
 const bare = token.replace('Bot ', '');
 const known = clients.get(bare);
 if (known) return known;

 const rest = new REST({
  api: `http://${process.argv.includes('--local') ? 'localhost' : 'nirn'}:8080/api`,
  makeRequest: (url, init) =>
   wrapper({ token: bare, method: init.method ?? 'GET', url }, () =>
    DefaultRestOptions.makeRequest(url, init),
   ),
 }).setToken(bare);
 clients.set(bare, rest);
 return rest;
};
