# ShopLedger

ShopLedger is a Node.js point of sale app for sales, stock, GST invoices, and Khata customer credit.

## Run locally

From the project directory, with Node.js and npm installed, run the following and open [http://localhost:3000](http://localhost:3000).

```sh
npm install
npm start
```

On first start, ShopLedger copies `data/db.example.json` to `data/db.json`. The starter includes demo products and a fictional customer so you can try cash and Khata orders. Later starts keep the existing database. Each clone has its own database, and Git ignores it. Update the example file to share changes to the starter data.

Run the automated tests with `node --test`. Set the optional `PORT` environment variable to use a different port. The admin export is disabled unless you set `SHOPLEDGER_ADMIN_KEY` in your environment.
