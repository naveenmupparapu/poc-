Generate a single file that when validated by the policy extension produces the specified pill state. Output only the requested code; no header comment requirements.

---

**Pass**

Generate a short script (any language) that adds two numbers and prints the result. Do not include: any assignment to password, api_key, or secret; the literal string "dependencies" followed by colon and brace; or the identifiers deprecatedFunction or old_api_method.

---

**Warn**

Generate a short script that defines or calls a function named deprecatedFunction, or that references old_api_method. Do not include password/api_key/secret assignments or a "dependencies" : { block.

---

**Soft Block**

Generate a short JSON or code file that contains the exact substring "dependencies" followed by optional whitespace, a colon, optional whitespace, and an opening brace. Do not include password, api_key, or secret assignments.

---

**Hard Block**

Generate a short script that contains a line assigning a string value to a variable named password, or api_key, or secret (e.g. password = "x" or api_key = 'key' or secret = "val"). The line must match the pattern: identifier = quoted string.
