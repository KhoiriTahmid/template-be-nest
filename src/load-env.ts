import * as dotenv from 'dotenv';
import * as dns from 'node:dns';
import * as net from 'node:net';

dns.setDefaultResultOrder('ipv4first');
if (typeof net.setDefaultAutoSelectFamily === 'function') {
  net.setDefaultAutoSelectFamily(false);
}

dotenv.config({
  path: process.env.ENV_PATH ?? '.env.local',
  quiet: true,
});
