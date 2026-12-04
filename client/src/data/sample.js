export const LANGUAGES = [
  { id: "javascript", label: "JavaScript", monaco: "javascript" },
  { id: "typescript", label: "TypeScript", monaco: "typescript" },
  { id: "python", label: "Python", monaco: "python" },
  { id: "java", label: "Java", monaco: "java" },
  { id: "c", label: "C", monaco: "c" },
  { id: "cpp", label: "C++", monaco: "cpp" },
  { id: "php", label: "PHP", monaco: "php" },
];

export const CODE_SAMPLES = [
  {
    id: "js-getuser",
    name: "JS: Unsafe User Loader (Demo)",
    language: "javascript",
    code: `function getUser(user) {
  var name = user.name;
  var unusedRole = "guest";
  if (user == null) {
    console.log("User loaded");
  }
  return name.toUpperCase();
}`,
  },
  {
    id: "js-auth",
    name: "JS: Assignment & Empty Catch",
    language: "javascript",
    code: `function checkAccess(role) {
  let isAdmin = false;
  try {
    if (isAdmin = true) {
      debugger;
      return "Granted";
    }
  } catch (err) {
  }
  return "Denied";
}`,
  },
  {
    id: "py-cart",
    name: "Python: Mutable Default & Bare Except",
    language: "python",
    code: `def add_to_cart(item, cart=[]):
    try:
        if item == None:
            return cart
        cart.append(item)
        return cart
    except:
        return []`,
  },
  {
    id: "c-buffer",
    name: "C: Buffer Overflow & If Assignment",
    language: "c",
    code: `#include <stdio.h>

int main() {
    char name[16];
    int authorized = 0;
    gets(name);
    if (authorized = 1) {
        printf("Welcome %s\\n", name);
    }
    return 0;
}`,
  },
  {
    id: "java-string",
    name: "Java: String Equality Bug",
    language: "java",
    code: `public class AuthCheck {
    public static boolean isAdmin(String role) {
        if (role == "admin") {
            return true;
        }
        return false;
    }
}`,
  },
];