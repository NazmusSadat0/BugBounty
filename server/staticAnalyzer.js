import * as acorn from "acorn";

function walkAST(node, visitor, parent = null) {
  if (!node || typeof node !== "object") return;
  visitor(node, parent);
  for (const key of Object.keys(node)) {
    if (key === "loc" || key === "start" || key === "end") continue;
    const child = node[key];
    if (Array.isArray(child)) {
      child.forEach((c) => walkAST(c, visitor, node));
    } else if (child && typeof child.type === "string") {
      walkAST(child, visitor, node);
    }
  }
}

function makeFinding({
  severity,
  line,
  title,
  explanation,
  whyItMatters,
  suggestion,
  debuggingQuestion,
  codePatch = null,
  category = "Static Analysis",
}) {
  return {
    id: `static-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    source: "static",
    status: "open",
    confidence: "high",
    severity,
    line: line || null,
    title,
    explanation,
    whyItMatters,
    suggestion,
    debuggingQuestion,
    codePatch,
    category,
  };
}

function analyzeJavaScript(code) {
  const findings = [];
  let ast;

  try {
    ast = acorn.parse(code, {
      ecmaVersion: "latest",
      sourceType: "module",
      locations: true,
      allowReturnOutsideFunction: true,
    });
  } catch (err) {
    findings.push(
      makeFinding({
        severity: "critical",
        line: err.loc?.line || 1,
        title: "Syntax error prevents full AST parsing",
        explanation: `Parser error: ${err.message}`,
        whyItMatters: "Code with syntax errors will fail to execute at runtime.",
        suggestion: "Fix the syntax issue near the highlighted line and re-run the review.",
        debuggingQuestion: "Are all brackets, parentheses, and quotes properly closed?",
        category: "Syntax",
      })
    );
    return findings;
  }

  const declaredVars = new Map(); // name -> { line, used }
  const memberAccesses = []; // { objName, propName, line }
  const nullCheckedVars = new Map(); // name -> earliest null-check line

  walkAST(ast, (node, parent) => {
    // 1. var declarations
    if (node.type === "VariableDeclaration" && node.kind === "var") {
      findings.push(
        makeFinding({
          severity: "warning",
          line: node.loc?.start.line,
          title: "Legacy 'var' declaration detected",
          explanation: "'var' is function-scoped and hoisted, which can cause unexpected variable leaks.",
          whyItMatters: "Block-level bugs and accidental variable shadowing happen easily with 'var'.",
          suggestion: "Replace 'var' with 'const' (if never reassigned) or 'let'.",
          debuggingQuestion: "Does this variable need to be reassigned, or can it be 'const'?",
          codePatch: "const value = ...; // or let value = ...;",
          category: "Best Practices",
        })
      );
    }

    // Track variable declarations for unused check
    if (node.type === "VariableDeclarator" && node.id?.type === "Identifier") {
      if (!declaredVars.has(node.id.name)) {
        declaredVars.set(node.id.name, { line: node.loc?.start.line, used: false });
      }
    }

    // Track identifier usage (excluding declaration ID and non-computed property keys)
    if (node.type === "Identifier") {
      const isDeclId = parent?.type === "VariableDeclarator" && parent.id === node;
      const isPropKey = parent?.type === "MemberExpression" && parent.property === node && !parent.computed;
      const isObjKey = parent?.type === "Property" && parent.key === node && !parent.computed;
      const isFnName =
        (parent?.type === "FunctionDeclaration" || parent?.type === "FunctionExpression") &&
        parent.id === node;

      if (!isDeclId && !isPropKey && !isObjKey && !isFnName && declaredVars.has(node.name)) {
        declaredVars.get(node.name).used = true;
      }
    }

    // 2. Loose equality == or !=
    if (node.type === "BinaryExpression" && (node.operator === "==" || node.operator === "!=")) {
      const strictOp = node.operator === "==" ? "===" : "!==";
      findings.push(
        makeFinding({
          severity: "warning",
          line: node.loc?.start.line,
          title: `Loose equality operator '${node.operator}' used`,
          explanation: `'${node.operator}' performs implicit type coercion before comparing values.`,
          whyItMatters: "Coercion can create subtle bugs (e.g., 0 == '' is true, '1' == true is true).",
          suggestion: `Use strict '${strictOp}' unless you intentionally want null/undefined coercion.`,
          debuggingQuestion: "Could either side of this comparison be a different type than expected?",
          codePatch: `// Prefer strict comparison:\nif (a ${strictOp} b) { ... }`,
          category: "Type Safety",
        })
      );

      // Track null/undefined checks
      if (node.left?.type === "Identifier" && (node.right?.value === null || node.right?.name === "undefined")) {
        nullCheckedVars.set(node.left.name, node.loc?.start.line);
      }
    }

    if (node.type === "BinaryExpression" && (node.operator === "===" || node.operator === "!==")) {
      if (node.left?.type === "Identifier" && (node.right?.value === null || node.right?.name === "undefined")) {
        nullCheckedVars.set(node.left.name, node.loc?.start.line);
      }
    }

    // 3. console.log statements
    if (
      node.type === "CallExpression" &&
      node.callee?.type === "MemberExpression" &&
      node.callee.object?.name === "console" &&
      node.callee.property?.name === "log"
    ) {
      findings.push(
        makeFinding({
          severity: "info",
          line: node.loc?.start.line,
          title: "Debug 'console.log' statement found",
          explanation: "A console.log call is present in the code.",
          whyItMatters: "Leftover debug logs clutter output and can accidentally leak sensitive user data.",
          suggestion: "Remove debug logs before shipping or replace with a structured logger.",
          debuggingQuestion: "Is this log still needed now that you are reviewing the code?",
          category: "Code Hygiene",
        })
      );
    }

    // 4. Empty catch blocks
    if (node.type === "CatchClause" && node.body?.body?.length === 0) {
      findings.push(
        makeFinding({
          severity: "error",
          line: node.loc?.start.line,
          title: "Empty 'catch' block swallows errors",
          explanation: "Errors thrown inside the try block are caught and silently ignored.",
          whyItMatters: "Silent failures make bugs extremely difficult to diagnose in production.",
          suggestion: "Log the error, show user feedback, or rethrow it if it cannot be handled here.",
          debuggingQuestion: "What should happen if the code inside 'try' fails?",
          codePatch: "catch (err) {\n  console.error('Operation failed:', err);\n}",
          category: "Error Handling",
        })
      );
    }

    // 5. debugger statements
    if (node.type === "DebuggerStatement") {
      findings.push(
        makeFinding({
          severity: "error",
          line: node.loc?.start.line,
          title: "'debugger' statement left in code",
          explanation: "A debugger breakpoint statement is present.",
          whyItMatters: "This pauses execution whenever browser developer tools are open.",
          suggestion: "Remove the 'debugger' statement.",
          debuggingQuestion: "Was this left over from a local debugging session?",
          category: "Code Hygiene",
        })
      );
    }

    // 6. Suspicious assignment inside conditions
    if (
      (node.type === "IfStatement" || node.type === "WhileStatement") &&
      node.test?.type === "AssignmentExpression"
    ) {
      findings.push(
        makeFinding({
          severity: "critical",
          line: node.test.loc?.start.line,
          title: "Suspicious assignment inside condition",
          explanation: "An assignment ('=') is used inside a conditional test instead of a comparison.",
          whyItMatters:
            "This overwrites the variable and evaluates the assigned value as truthy/falsy, which is almost always a typo for '==='.",
          suggestion: "Replace '=' with '===' if you intended to compare values.",
          debuggingQuestion: "Did you mean to compare these values instead of assigning?",
          codePatch: "if (a === b) { ... }",
          category: "Logic Bug",
        })
      );
    }

    // Track property accesses for null-before-check detection
    if (
      node.type === "MemberExpression" &&
      !node.optional &&
      node.object?.type === "Identifier" &&
      node.object.name !== "console" &&
      node.object.name !== "Math" &&
      node.object.name !== "Object" &&
      node.object.name !== "Array" &&
      node.object.name !== "JSON"
    ) {
      memberAccesses.push({
        objName: node.object.name,
        propName: node.property?.name || "property",
        line: node.loc?.start.line,
      });
    }
  });

  // 7. Potential unused variables
  for (const [name, info] of declaredVars.entries()) {
    if (!info.used) {
      findings.push(
        makeFinding({
          severity: "warning",
          line: info.line,
          title: `Potential unused variable '${name}'`,
          explanation: `Variable '${name}' is declared but does not appear to be read anywhere in this snippet.`,
          whyItMatters: "Unused variables add clutter and often indicate an incomplete refactor or a typo.",
          suggestion: `Remove '${name}' if unnecessary, or verify if you meant to use it later.`,
          debuggingQuestion: `Did you forget to use '${name}' in a calculation or return statement?`,
          category: "Code Hygiene",
        })
      );
    }
  }

  // 8. Potential null/undefined property access before null check
  for (const access of memberAccesses) {
    const checkLine = nullCheckedVars.get(access.objName);
    if (checkLine && access.line < checkLine) {
      findings.push(
        makeFinding({
          severity: "critical",
          line: access.line,
          title: `Potential null/undefined access on '${access.objName}.${access.propName}'`,
          explanation: `'${access.objName}.${access.propName}' is accessed on line ${access.line}, before '${access.objName}' is checked for null/undefined on line ${checkLine}.`,
          whyItMatters: `If '${access.objName}' is null or undefined, this line will throw a runtime TypeError before the null check ever runs.`,
          suggestion: `Move the null check above line ${access.line}, or use optional chaining ('${access.objName}?.${access.propName}').`,
          debuggingQuestion: `Can '${access.objName}' be null or undefined when this function is called?`,
          codePatch: `if (!${access.objName}) return null;\nconst value = ${access.objName}.${access.propName};`,
          category: "Null Safety",
        })
      );
    }
  }

  return findings;
}

function analyzeTypeScriptFallback(code) {
  const findings = [];
  const lines = code.split("\n");

  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    const trimmed = lineText.trim();

    if (/:\s*any\b/.test(trimmed)) {
      findings.push(
        makeFinding({
          severity: "warning",
          line: lineNum,
          title: "Explicit 'any' type weakens type safety",
          explanation: "Using 'any' disables TypeScript's type checking for this value.",
          whyItMatters: "Runtime type errors can slip through undetected.",
          suggestion: "Use a specific type, interface, or 'unknown' instead of 'any'.",
          debuggingQuestion: "What exact shape or type do you expect this value to have?",
          category: "Type Safety",
        })
      );
    }
    if (/\bvar\s+\w+/.test(trimmed)) {
      findings.push(
        makeFinding({
          severity: "warning",
          line: lineNum,
          title: "Legacy 'var' declaration detected",
          explanation: "'var' is function-scoped and hoisted.",
          whyItMatters: "Can cause accidental scoping bugs.",
          suggestion: "Use 'const' or 'let' instead.",
          debuggingQuestion: "Can this variable be declared with 'const'?",
          category: "Best Practices",
        })
      );
    }
    if (/[^=!]==[^=]|[^!]!=[^=]/.test(trimmed)) {
      findings.push(
        makeFinding({
          severity: "warning",
          line: lineNum,
          title: "Loose equality operator used",
          explanation: "Loose '==' or '!=' performs implicit type coercion.",
          whyItMatters: "May produce unexpected truthy/falsy matches.",
          suggestion: "Use strict '===' or '!=='.",
          debuggingQuestion: "Are both sides guaranteed to be the same type?",
          category: "Type Safety",
        })
      );
    }
    if (/\bconsole\.log\s*\(/.test(trimmed)) {
      findings.push(
        makeFinding({
          severity: "info",
          line: lineNum,
          title: "Debug 'console.log' statement found",
          explanation: "Leftover debug logging statement.",
          whyItMatters: "Clutters output and can leak data.",
          suggestion: "Remove before production.",
          debuggingQuestion: "Is this debug log still needed?",
          category: "Code Hygiene",
        })
      );
    }
    if (/\bdebugger\b/.test(trimmed)) {
      findings.push(
        makeFinding({
          severity: "error",
          line: lineNum,
          title: "'debugger' statement left in code",
          explanation: "Pauses execution when DevTools is open.",
          whyItMatters: "Interrupts normal app execution.",
          suggestion: "Remove the 'debugger' statement.",
          debuggingQuestion: "Was this left from local debugging?",
          category: "Code Hygiene",
        })
      );
    }
  });

  return findings;
}

function analyzeOtherLanguages(code, language) {
  const findings = [];
  const lines = code.split("\n");

  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    const trimmed = lineText.trim();

    if (language === "python") {
      if (/^except\s*:\s*$/.test(trimmed)) {
        findings.push(
          makeFinding({
            severity: "warning",
            line: lineNum,
            title: "Bare 'except:' clause detected",
            explanation: "A bare 'except:' catches all exceptions, including SystemExit and KeyboardInterrupt.",
            whyItMatters: "It can hide unexpected bugs and make your script hard to terminate.",
            suggestion: "Catch a specific exception such as 'except ValueError as e:'.",
            debuggingQuestion: "Which specific exception are you actually expecting here?",
            codePatch: "except Exception as e:\n    print(f'Error: {e}')",
            category: "Error Handling",
          })
        );
      }
      if (/def\s+\w+\s*\([^)]*=\s*(\[\]|\{\})/.test(trimmed)) {
        findings.push(
          makeFinding({
            severity: "error",
            line: lineNum,
            title: "Potential mutable default argument",
            explanation: "Using a mutable list [] or dict {} as a default parameter shares that object across function calls.",
            whyItMatters: "Data appended in one call will unexpectedly persist into future calls.",
            suggestion: "Default to 'None' and initialize the list/dict inside the function body.",
            debuggingQuestion: "Should each call to this function start with a fresh collection?",
            codePatch: "def add_item(item, items=None):\n    if items is None:\n        items = []",
            category: "Logic Bug",
          })
        );
      }
      if (/\b==\s*None\b|\b!=\s*None\b/.test(trimmed)) {
        findings.push(
          makeFinding({
            severity: "info",
            line: lineNum,
            title: "Comparison to None using == or !=",
            explanation: "PEP 8 recommends using 'is None' or 'is not None' for identity checks.",
            whyItMatters: "Custom objects can override __eq__, causing '== None' to behave unexpectedly.",
            suggestion: "Replace '== None' with 'is None'.",
            debuggingQuestion: "Are you checking if the variable is literally None?",
            category: "Best Practices",
          })
        );
      }
    }

    if (language === "c" || language === "cpp") {
      if (/\bgets\s*\(/.test(trimmed)) {
        findings.push(
          makeFinding({
            severity: "critical",
            line: lineNum,
            title: "Unsafe 'gets()' function used",
            explanation: "'gets()' does not check buffer bounds and was removed from modern C standards.",
            whyItMatters: "Input longer than the buffer causes a buffer overflow vulnerability or crash.",
            suggestion: "Use 'fgets(buffer, sizeof(buffer), stdin)' instead.",
            debuggingQuestion: "What happens if the user enters more characters than the buffer size?",
            codePatch: "fgets(buf, sizeof(buf), stdin);",
            category: "Memory Safety",
          })
        );
      }
      if (/if\s*\(\s*\w+\s*=\s*[^=]/.test(trimmed)) {
        findings.push(
          makeFinding({
            severity: "critical",
            line: lineNum,
            title: "Suspicious assignment inside 'if' condition",
            explanation: "Single '=' inside an 'if' statement assigns a value instead of comparing.",
            whyItMatters: "This modifies the variable and can cause the branch to always run.",
            suggestion: "Use '==' for comparison.",
            debuggingQuestion: "Did you intend to compare values with '=='?",
            category: "Logic Bug",
          })
        );
      }
    }

    if (language === "java") {
      if (/\b\w+\s*==\s*["']/.test(trimmed) || /["']\s*==\s*\w+/.test(trimmed)) {
        findings.push(
          makeFinding({
            severity: "error",
            line: lineNum,
            title: "String comparison using '=='",
            explanation: "In Java, '==' compares object references, not string contents.",
            whyItMatters: "Two identical strings created separately may evaluate to false with '=='.",
            suggestion: 'Use \'.equals()\' (e.g., "admin".equals(role)).',
            debuggingQuestion: "Could this string come from user input or a new String instance?",
            codePatch: 'if ("expected".equals(value)) { ... }',
            category: "Logic Bug",
          })
        );
      }
    }

    if (language === "php") {
      if (/\bmysql_query\s*\(/.test(trimmed)) {
        findings.push(
          makeFinding({
            severity: "critical",
            line: lineNum,
            title: "Deprecated 'mysql_query()' detected",
            explanation: "The ext/mysql extension was removed in PHP 7 and encourages SQL injection.",
            whyItMatters: "Code using mysql_query will not run on modern PHP and poses severe security risks.",
            suggestion: "Migrate to PDO or MySQLi with prepared statements.",
            debuggingQuestion: "Is user input being concatenated directly into this SQL query?",
            category: "Security",
          })
        );
      }
    }
  });

  return findings;
}

export function runStaticAnalysis(code, language) {
  const lang = (language || "javascript").toLowerCase();
  if (lang === "javascript") {
    return {
      engine: "AST Static Analyzer (Acorn)",
      findings: analyzeJavaScript(code),
    };
  }
  if (lang === "typescript") {
    return {
      engine: "Targeted Rule Scanner (TypeScript)",
      findings: analyzeTypeScriptFallback(code),
    };
  }
  return {
    engine: `Targeted Rule Scanner (${lang.toUpperCase()})`,
    findings: analyzeOtherLanguages(code, lang),
  };
}