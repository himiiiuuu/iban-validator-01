# Fastest Bulk IBAN Checksum Validator in Node

![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/himiiiuuu/iban-validator-01/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/himiiiuuu/iban-validator-01/reward.svg)

Entry for the make.fun bounty "Fastest Bulk IBAN Checksum Validator in
Node". `main.ts` (plain JavaScript, Node.js 22 standard library only)
reads the single `/input/<id>.in` file and writes one
`<CC> VALID` / `<CC> INVALID` (or `XX INVALID`) line per input line to
`/output/<id>.out`.

Approach: one pass over the input bytes with a 256-entry classification
table (space, LF, digit value, letter value 10-35 for both cases,
anything else invalid). Spaces are skipped and lower case is folded by
the table. The mod-97 remainder of the part after the first four
characters is accumulated incrementally (letters contribute two decimal
digits) and reduced only when it grows large; the rotated checksum is
then `(r * 27 + A) % 97`, since the first four characters expand to
exactly six decimal digits and `10^6 mod 97 = 27`. The header (first
four non-space characters) and body are separate loops, and a bad
header — which already decides the answer — skips straight to the next
line. Answers are written as bytes into a preallocated buffer and
flushed with a single write. No BigInt, no regular expressions, no
per-line strings.
