#!/usr/bin/env python3
"""A small Luau checker for the Roblox port (no Luau tools are installed here): it parses each file with Luau's
grammar - Lua 5.1 plus compound assignment (+= -= *= /= //= %= ..= ^=), //, continue, if-then-else expressions,
type annotations (local x: T, function f(a: T): R, generics, export type, :: casts), backtick strings - and reports
syntax errors, then walks the scopes and reports every name that is read or assigned without being declared (a typo,
a missing require, a local used before its line) unless it's a Roblox / Luau global.

    python3 tools/roblox/luau_check.py roblox/src            (every .luau under it)
    python3 tools/roblox/luau_check.py file.luau ...

Exit code 1 if anything is reported. It doesn't type-check, and it can't see runtime errors (nil fields, wrong
arguments): those still need a playtest in Studio."""
import os
import re
import sys

GLOBALS = set("""
game workspace script plugin shared _G Enum Instance Vector2 Vector3 CFrame Color3 ColorSequence ColorSequenceKeypoint
NumberSequence NumberSequenceKeypoint NumberRange UDim UDim2 Rect Random TweenInfo Font BrickColor Ray RaycastParams
PhysicsService DateTime task wait delay spawn tick time os math string table coroutine bit32 utf8 buffer debug print warn
error assert pcall xpcall select type typeof tostring tonumber ipairs pairs next rawget rawset rawequal rawlen
setmetatable getmetatable unpack require newproxy gcinfo collectgarbage loadstring settings UserSettings elapsedTime
""".split())

KEYWORDS = {"and", "break", "do", "else", "elseif", "end", "false", "for", "function", "if", "in", "local", "nil", "not",
            "or", "repeat", "return", "then", "true", "until", "while"}
# multi-char symbols, longest first
SYMBOLS = ["...", "..=", "//=", "==", "~=", "<=", ">=", "..", "::", "->", "+=", "-=", "*=", "/=", "%=", "^=", "//",
           "+", "-", "*", "/", "%", "^", "#", "<", ">", "=", "(", ")", "{", "}", "[", "]", ";", ":", ",", ".", "&", "|", "?"]


class LuauError(Exception):
    pass


def tokenize(src):
    """-> list of (kind, value, line): kind = name / number / string / kw / sym / eof."""
    toks, i, line, n = [], 0, 1, len(src)
    while i < n:
        c = src[i]
        if c == "\n":
            line += 1
            i += 1
            continue
        if c in " \t\r":
            i += 1
            continue
        if src.startswith("--", i):
            m = re.match(r"--\[(=*)\[", src[i:])
            if m:
                close = "]" + m.group(1) + "]"
                j = src.find(close, i)
                if j < 0:
                    raise LuauError(f"line {line}: unfinished long comment")
                line += src.count("\n", i, j)
                i = j + len(close)
            else:
                j = src.find("\n", i)
                i = n if j < 0 else j
            continue
        m = re.match(r"\[(=*)\[", src[i:])
        if m:
            close = "]" + m.group(1) + "]"
            j = src.find(close, i)
            if j < 0:
                raise LuauError(f"line {line}: unfinished long string")
            toks.append(("string", src[i:j + len(close)], line))
            line += src.count("\n", i, j)
            i = j + len(close)
            continue
        if c in "\"'`":
            j = i + 1
            while j < n and src[j] != c:
                if src[j] == "\\":
                    j += 1
                elif src[j] == "\n" and c != "`":
                    raise LuauError(f"line {line}: unfinished string")
                j += 1
            if j >= n:
                raise LuauError(f"line {line}: unfinished string")
            toks.append(("string", src[i:j + 1], line))
            line += src.count("\n", i, j)
            i = j + 1
            continue
        m = re.match(r"0[xX][0-9a-fA-F_]+|0[bB][01_]+|(\d[\d_]*\.?[\d_]*|\.\d[\d_]*)([eE][+-]?\d+)?", src[i:])
        if m and m.group(0) and (c.isdigit() or (c == "." and i + 1 < n and src[i + 1].isdigit())):
            toks.append(("number", m.group(0), line))
            i += len(m.group(0))
            continue
        m = re.match(r"[A-Za-z_][A-Za-z0-9_]*", src[i:])
        if m:
            w = m.group(0)
            toks.append(("kw" if w in KEYWORDS else "name", w, line))
            i += len(w)
            continue
        for s in SYMBOLS:
            if src.startswith(s, i):
                toks.append(("sym", s, line))
                i += len(s)
                break
        else:
            raise LuauError(f"line {line}: unexpected character {c!r}")
    toks.append(("eof", "", line))
    return toks


class Parser:
    """Recursive descent over Luau's grammar, recording scopes: every read / write of a name is checked against the
    locals in scope (and the globals), so undeclared names are reported."""

    def __init__(self, toks, fname):
        self.t, self.p, self.fname = toks, 0, fname
        self.scopes = [set()]
        self.problems = []
        self.types = [set()]

    # ---- tokens
    def peek(self, k=0):
        return self.t[min(self.p + k, len(self.t) - 1)]

    def next(self):
        tok = self.t[self.p]
        self.p += 1
        return tok

    def check(self, kind, value=None, k=0):
        tok = self.peek(k)
        return tok[0] == kind and (value is None or tok[1] == value)

    def accept(self, kind, value=None):
        if self.check(kind, value):
            return self.next()
        return None

    def expect(self, kind, value=None):
        tok = self.peek()
        if tok[0] != kind or (value is not None and tok[1] != value):
            raise LuauError(f"line {tok[2]}: expected {value or kind}, got {tok[1] or tok[0]!r}")
        return self.next()

    # ---- scopes
    def push(self):
        self.scopes.append(set())

    def pop(self):
        self.scopes.pop()

    def declare(self, name):
        self.scopes[-1].add(name)

    def use(self, name, line):
        for s in reversed(self.scopes):
            if name in s:
                return
        if name not in GLOBALS:
            self.problems.append(f"{self.fname}:{line}: '{name}' isn't declared (a typo, a missing local / require, or used before its line?)")

    # ---- blocks
    def block(self, ends=("end",)):
        while not (self.check("eof") or (self.peek()[0] == "kw" and self.peek()[1] in ends)):
            if self.check("kw", "return"):
                self.next()
                if not (self.check("eof") or self.check("sym", ";") or (self.peek()[0] == "kw" and self.peek()[1] in ends)):
                    self.exprlist()
                self.accept("sym", ";")
                continue
            self.statement()

    def statement(self):
        tok = self.peek()
        if tok[0] == "sym" and tok[1] == ";":
            self.next()
            return
        if tok[0] == "kw":
            w = tok[1]
            if w == "local":
                self.next()
                if self.accept("kw", "function"):
                    name = self.expect("name")[1]
                    self.declare(name)
                    self.funcbody()
                    return
                names = []
                while True:
                    names.append(self.expect("name")[1])
                    self.attrib()
                    if self.accept("sym", ":"):
                        self.type_()
                    if not self.accept("sym", ","):
                        break
                if self.accept("sym", "="):
                    self.exprlist()
                for nm in names:
                    self.declare(nm)
                return
            if w == "function":
                self.next()
                nt = self.expect("name")
                self.use(nt[1], nt[2])
                while self.accept("sym", "."):
                    self.expect("name")
                method = False
                if self.accept("sym", ":"):
                    self.expect("name")
                    method = True
                self.funcbody(method)
                return
            if w == "if":
                self.next()
                self.expr()
                self.expect("kw", "then")
                self.push(); self.block(("elseif", "else", "end")); self.pop()
                while self.accept("kw", "elseif"):
                    self.expr()
                    self.expect("kw", "then")
                    self.push(); self.block(("elseif", "else", "end")); self.pop()
                if self.accept("kw", "else"):
                    self.push(); self.block(); self.pop()
                self.expect("kw", "end")
                return
            if w == "while":
                self.next()
                self.expr()
                self.expect("kw", "do")
                self.push(); self.block(); self.pop()
                self.expect("kw", "end")
                return
            if w == "do":
                self.next()
                self.push(); self.block(); self.pop()
                self.expect("kw", "end")
                return
            if w == "repeat":
                self.next()
                self.push()
                self.block(("until",))
                self.expect("kw", "until")
                self.expr()
                self.pop()
                return
            if w == "for":
                self.next()
                names = [self.expect("name")[1]]
                if self.accept("sym", ":"):
                    self.type_()
                if self.accept("sym", "="):
                    self.expr(); self.expect("sym", ",") ; self.expr()
                    if self.accept("sym", ","):
                        self.expr()
                else:
                    while self.accept("sym", ","):
                        names.append(self.expect("name")[1])
                        if self.accept("sym", ":"):
                            self.type_()
                    self.expect("kw", "in")
                    self.exprlist()
                self.expect("kw", "do")
                self.push()
                for nm in names:
                    self.declare(nm)
                self.block()
                self.pop()
                self.expect("kw", "end")
                return
            if w == "break":
                self.next()
                return
        if tok[0] == "name" and tok[1] == "continue" and not (self.check("sym", "=", 1) or self.check("sym", "(", 1) or self.check("sym", ".", 1)):
            self.next()
            return
        if tok[0] == "name" and tok[1] in ("type", "export") and (self.check("name", None, 1) or self.check("name", "type", 1)):
            if tok[1] == "export":
                self.next()
            self.expect("name", "type")
            name = self.expect("name")[1]
            if self.accept("sym", "<"):
                while not self.accept("sym", ">"):
                    self.next()
            self.expect("sym", "=")
            self.type_()
            self.types[-1].add(name)
            return
        # an expression statement: a call, or an assignment
        targets = [self.suffixedexp(write=True)]
        while self.accept("sym", ","):
            targets.append(self.suffixedexp(write=True))
        if self.peek()[0] == "sym" and self.peek()[1] in ("=", "+=", "-=", "*=", "/=", "//=", "%=", "^=", "..="):
            self.next()
            self.exprlist()
            return
        if len(targets) == 1 and targets[0] == "call":
            return
        tk = self.peek()
        raise LuauError(f"line {tk[2]}: syntax error near {tk[1] or tk[0]!r} (not a call or an assignment)")

    def attrib(self):
        if self.check("sym", "<") and self.check("name", None, 1):
            self.next(); self.next(); self.expect("sym", ">")

    def funcbody(self, method=False):
        if self.accept("sym", "<"):  # generics
            depth = 1
            while depth:
                tk = self.next()
                if tk[1] == "<":
                    depth += 1
                elif tk[1] == ">":
                    depth -= 1
        self.expect("sym", "(")
        self.push()
        if method:
            self.declare("self")
        if not self.check("sym", ")"):
            while True:
                if self.accept("sym", "..."):
                    if self.accept("sym", ":"):
                        self.type_()
                    break
                self.declare(self.expect("name")[1])
                if self.accept("sym", ":"):
                    self.type_()
                if not self.accept("sym", ","):
                    break
        self.expect("sym", ")")
        if self.accept("sym", ":"):
            self.rettype()
        self.block()
        self.expect("kw", "end")
        self.pop()

    # ---- types (parsed only to skip them correctly)
    def rettype(self):
        if self.check("sym", "("):
            self.type_()
        else:
            self.type_()

    def type_(self):
        self.simpletype()
        while self.peek()[0] == "sym" and self.peek()[1] in ("|", "&", "?"):
            if self.next()[1] == "?":
                continue
            self.simpletype()

    def simpletype(self):
        tok = self.peek()
        if tok[0] == "kw" and tok[1] in ("nil", "true", "false"):
            self.next(); return
        if tok[0] == "string":
            self.next(); return
        if tok[0] == "name" and tok[1] == "typeof":
            self.next(); self.expect("sym", "("); self.expr(); self.expect("sym", ")"); return
        if tok[0] == "name":
            self.next()
            while self.accept("sym", "."):
                self.expect("name")
            if self.accept("sym", "<"):
                while True:
                    self.type_()
                    if not self.accept("sym", ","):
                        break
                self.expect("sym", ">")
            return
        if self.accept("sym", "{"):
            while not self.check("sym", "}"):
                if self.accept("sym", "["):
                    self.type_(); self.expect("sym", "]"); self.expect("sym", ":"); self.type_()
                elif self.check("name") and self.check("sym", ":", 1):
                    self.next(); self.next(); self.type_()
                else:
                    self.type_()
                if not (self.accept("sym", ",") or self.accept("sym", ";")):
                    break
            self.expect("sym", "}")
            return
        if self.accept("sym", "("):
            if not self.check("sym", ")"):
                while True:
                    if self.check("name") and self.check("sym", ":", 1):
                        self.next(); self.next()
                    if self.accept("sym", "..."):
                        if self.check("name"):
                            self.type_()
                    else:
                        self.type_()
                    if not self.accept("sym", ","):
                        break
            self.expect("sym", ")")
            if self.accept("sym", "->"):
                self.type_()
            return
        if self.accept("sym", "..."):
            self.type_(); return
        raise LuauError(f"line {tok[2]}: bad type near {tok[1]!r}")

    # ---- expressions
    BINOPS = {"or": 1, "and": 2, "<": 3, ">": 3, "<=": 3, ">=": 3, "~=": 3, "==": 3, "..": 5, "+": 6, "-": 6,
              "*": 7, "/": 7, "//": 7, "%": 7, "^": 10}

    def exprlist(self):
        self.expr()
        while self.accept("sym", ","):
            self.expr()

    def expr(self, limit=0):
        tok = self.peek()
        if (tok[0] == "kw" and tok[1] == "not") or (tok[0] == "sym" and tok[1] in ("-", "#")):
            self.next()
            self.expr(8)
        else:
            self.simpleexp()
        while True:
            tok = self.peek()
            op = tok[1] if tok[0] in ("sym", "kw") else None
            prec = self.BINOPS.get(op)
            if prec is None or prec <= limit:
                break
            self.next()
            self.expr(prec - 1 if op in ("..", "^") else prec)
        if self.accept("sym", "::"):
            self.type_()

    def simpleexp(self):
        tok = self.peek()
        if tok[0] in ("number", "string"):
            self.next(); return
        if tok[0] == "kw" and tok[1] in ("nil", "true", "false"):
            self.next(); return
        if tok[0] == "sym" and tok[1] == "...":
            self.next(); return
        if tok[0] == "sym" and tok[1] == "{":
            self.table(); return
        if tok[0] == "kw" and tok[1] == "function":
            self.next(); self.funcbody(); return
        if tok[0] == "kw" and tok[1] == "if":  # if-then-else expression
            self.next(); self.expr(); self.expect("kw", "then"); self.expr()
            while self.accept("kw", "elseif"):
                self.expr(); self.expect("kw", "then"); self.expr()
            self.expect("kw", "else"); self.expr()
            return
        self.suffixedexp()

    def primaryexp(self, write=False):
        tok = self.peek()
        if tok[0] == "name":
            self.next()
            self.use(tok[1], tok[2])
            return
        if self.accept("sym", "("):
            self.expr()
            self.expect("sym", ")")
            return
        raise LuauError(f"line {tok[2]}: unexpected {tok[1] or tok[0]!r}")

    def suffixedexp(self, write=False):
        """-> 'call' if it ends in a call, else 'var'."""
        self.primaryexp(write)
        last = "var"
        while True:
            if self.accept("sym", "."):
                self.expect("name"); last = "var"
            elif self.accept("sym", "["):
                self.expr(); self.expect("sym", "]"); last = "var"
            elif self.check("sym", ":") and self.check("name", None, 1) and (self.check("sym", "(", 2) or self.check("string", None, 2) or self.check("sym", "{", 2)):
                self.next(); self.next(); self.args(); last = "call"
            elif self.check("sym", "(") or self.check("string") or self.check("sym", "{"):
                if self.check("sym", "(") and self.peek()[2] != self.t[self.p - 1][2]:
                    break  # (a call's "(" on a new line is ambiguous in Lua; Luau treats it as a new statement)
                self.args(); last = "call"
            else:
                return last

    def args(self):
        if self.check("string"):
            self.next(); return
        if self.check("sym", "{"):
            self.table(); return
        self.expect("sym", "(")
        if not self.check("sym", ")"):
            self.exprlist()
        self.expect("sym", ")")

    def table(self):
        self.expect("sym", "{")
        while not self.check("sym", "}"):
            if self.accept("sym", "["):
                self.expr(); self.expect("sym", "]"); self.expect("sym", "="); self.expr()
            elif self.check("name") and self.check("sym", "=", 1):
                self.next(); self.next(); self.expr()
            else:
                self.expr()
            if not (self.accept("sym", ",") or self.accept("sym", ";")):
                break
        self.expect("sym", "}")


def check_file(path):
    src = open(path, encoding="utf-8").read()
    try:
        p = Parser(tokenize(src), path)
        p.block(())
        if not p.check("eof"):
            tok = p.peek()
            raise LuauError(f"line {tok[2]}: unexpected {tok[1]!r} (an extra 'end'?)")
        return p.problems
    except LuauError as e:
        return [f"{path}: {e}"]


def main():
    files = []
    for a in sys.argv[1:] or ["roblox/src"]:
        if os.path.isdir(a):
            for root, _, names in os.walk(a):
                files += [os.path.join(root, n) for n in names if n.endswith(".luau")]
        else:
            files.append(a)
    problems = []
    for f in sorted(files):
        problems += check_file(f)
    for pr in problems:
        print(pr)
    print(f"luau_check: {len(files)} files, {len(problems)} problem(s)")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
