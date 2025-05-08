# Code Style and Development Guidelines

## Naming Conventions

- Use `camelCase` for variables and functions.
- Use `PascalCase` for component names.
    - Example: `ShoppingCart`
- Keep naming conventions consistent across front-end and back-end.
- Use descriptive and declarative names for IDs:
    - In the `User` class: `userId`, `username`
    - In the `Game` class: `gameId`, `gameDescription`

## Code Structure and Readability

- Separate rendering logic from business logic for better maintainability.
- Use interfaces and classes for objekts, avoid type "any" if possible.
- Follow recognized design patterns.
- Comment only when necessary — comment to clarify logic, not to describe what is obvious.
- Use JavaDoc-style comments for functions when needed.

## Git Workflow

- **Branch Naming:**
    - Format: `feature/<YouTrack-Ticket-Nr>-<description>` or `fix/<YouTrack-Ticket-Nr>-<description>`
    - Examples:
        - `feature/57-frontend-todolist-create`
        - `fix/58-frontend-login-submit`

- **Pull Requests:**
    - PRs should be made against the `dev` branch.
    - PRs require a code review by another team member before being approved.
    - PRs from `dev` to `main` occur on a **weekly** basis.

## Database Guidelines

- Table names should be **plural** unless Supabase provides them in singular.
- Example:  
  Table: `users`  
  Columns: `userId`, `username`, `birthdate`

## Function Decomposition

If a function grows too large, split it into smaller, single-responsibility parts.

**Example:**
```ts
function showUser() {
  const user: User = getUser();    // returns a User object
  renderUser(user);                // displays user data
}
```

## Code Formatting

- Use **2 spaces** instead of 4 for indentation (to avoid excessive whitespace).
- Break lines early to maintain single-line visibility (avoid horizontal scrolling when possible).

## CSS Guidelines

- Use `style.css` or a **global CSS file** for styling shared across components.
- Use **component-specific CSS** only if:
  - The style is unique to that component, or
  - The component needs different styles on specific subpages.

## React Best Practices

- Follow established **React naming conventions**.
- Maintain **consistency and modularity** in your component and file organization.
- Use mainly the Expo Documentations for more information: https://docs.expo.dev