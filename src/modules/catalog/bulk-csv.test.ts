import test from "node:test";
import assert from "node:assert/strict";
import {parseBulkCsv,csvLine,exactAmountPaise,requireUniqueRows} from "./bulk-csv.ts";
test("CSV supports quotes, commas, CRLF and multiline fields",()=>{assert.deepEqual(parseBulkCsv('name,description\r\n'+csvLine(['A, B','Line 1\n"Line 2"']),["name","description"]),[{name:"A, B",description:'Line 1\n"Line 2"'}]);});
test("CSV rejects bad header, malformed quotes, wrong row widths and oversized batches",()=>{for(const raw of ['a,c\n1,2','a,b\n"bad,2','a,b\n1','a,b\n"x"x,2'])assert.throws(()=>parseBulkCsv(raw,["a","b"]));assert.throws(()=>parseBulkCsv("a\n1\n2",["a"],1));});
test("Money precision and duplicate safety",()=>{assert.equal(exactAmountPaise("123.05"),12305);assert.equal(exactAmountPaise("0.01"),1);for(const value of ["1e4","-1","1.234","NaN","50000000.01",""])assert.throws(()=>exactAmountPaise(value));assert.throws(()=>requireUniqueRows(["x","x"],x=>x));});
