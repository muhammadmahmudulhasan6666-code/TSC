import { openCore } from "./load.mjs";
import { FNS, call } from "../app.ts";
const { tx, db } = openCore();
console.log("loaded", db.count("auth_users"), Object.keys(FNS).length);
console.log(JSON.stringify(tx(null, (c) => call(c, "get_home_stats", {}))).slice(0, 300));
