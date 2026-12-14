const { createApp, memoryStore } = require('./app');

async function mongoStore() {
  const { MongoClient } = require('mongodb');
  const { MONGO_HOST, DB_USER, DB_PASSWORD } = process.env;
  const auth = DB_USER ? `${encodeURIComponent(DB_USER)}:${encodeURIComponent(DB_PASSWORD)}@` : '';
  const client = await MongoClient.connect(`mongodb://${auth}${MONGO_HOST}:27017/?authSource=admin`);
  const col = client.db('catsdogs').collection('votes');
  return {
    name: 'mongodb',
    add: (o) => col.updateOne({ _id: o }, { $inc: { count: 1 } }, { upsert: true }),
    all: async () => {
      const votes = { cats: 0, dogs: 0 };
      for (const d of await col.find().toArray()) votes[d._id] = d.count;
      return votes;
    },
  };
}

(async () => {
  const store = process.env.MONGO_HOST ? await mongoStore() : memoryStore();
  const port = process.env.PORT || 3000;
  createApp(store).listen(port, () => console.log(`listening on ${port}, storage=${store.name}`));
})().catch((e) => { console.error(e.message); process.exit(1); });

process.on('SIGTERM', () => process.exit(0));
