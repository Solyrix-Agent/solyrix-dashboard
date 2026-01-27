import Redis from 'ioredis';
declare global {
  var redis: Redis | undefined;
}

let redis: Redis;

if (!global.redis) {
  global.redis = new Redis({
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
    password: process.env.REDIS_PASSWORD,
    tls: {},
  });
}

redis = global.redis;

export default redis;