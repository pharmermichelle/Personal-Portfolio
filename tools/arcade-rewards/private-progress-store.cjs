"use strict";

const { DatabaseSync } = require("node:sqlite");

// Private pilot storage. The caller supplies receipts from trusted server events.
function openProgressStore(databasePath) {
  const db = new DatabaseSync(databasePath);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS progress_receipts (
      account TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL,
      PRIMARY KEY (account, id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS reward_claims (
      account TEXT NOT NULL, claim TEXT NOT NULL, item TEXT NOT NULL,
      PRIMARY KEY (account, claim)
    ) STRICT;
  `);
  const addReceipt = db.prepare("INSERT OR IGNORE INTO progress_receipts VALUES (?, ?, ?)");
  const receiptsFor = db.prepare("SELECT payload FROM progress_receipts WHERE account = ?");
  const ownedBy = db.prepare("SELECT DISTINCT item FROM reward_claims WHERE account = ?");
  const find = db.prepare("SELECT item FROM reward_claims WHERE account = ? AND claim = ?");
  const grant = db.prepare("INSERT INTO reward_claims VALUES (?, ?, ?)");
  const readReceipts = account => receiptsFor.all(account).map(row => JSON.parse(row.payload));
  const earned = item => ({ status: "earned", item });

  return {
    recordTrustedReceipt(receipt) {
      if (typeof receipt?.account !== "string" || !receipt.account ||
          typeof receipt.id !== "string" || !receipt.id) throw new TypeError("Receipt owner and ID required");
      return addReceipt.run(receipt.account, receipt.id, JSON.stringify(receipt)).changes === 1;
    },
    read(account) {
      return {
        receipts: readReceipts(account),
        owned: new Set(ownedBy.all(account).map(row => row.item))
      };
    },
    transact(account, operation) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = operation({
          receipts: readReceipts(account),
          findClaim(key) {
            const row = find.get(account, key);
            return row && earned(row.item);
          },
          grantOnce(key, item) {
            grant.run(account, key, item);
            return earned(item);
          }
        });
        db.exec("COMMIT");
        return result;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    close() { db.close(); }
  };
}

module.exports = { openProgressStore };
