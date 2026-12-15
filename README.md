<p align="center">
  <a href="https://devembers.com">
    <img src="resources/icons/logo.png" alt="DevEmbers" width="120" />
  </a>
</p>
<p align="center">
  <strong>Built by <a href="https://devembers.com">DevEmbers</a></strong>
</p>

---

# Projectify

A zero-configuration project manager for VS Code. Organize, group, tag, and switch between your projects from the sidebar.

## Groups

Keep projects in nested groups and pin favorites to the top. Select **Open** to see projects across windows or **Favorites** to see just your pinned projects. Switch to **Compact rows** when you want more names on screen.

![Groups View](resources/screenshots/groups.png)

## Tags

Choose one or more tags to see projects with any of those tags. Combine tags with a search or the **Open** filter. Expand **Manage tags** to add, recolor, rename, or delete a tag.

![Tags View](resources/screenshots/tags.png)

## Configure

Customize each project with icons, emoji, tags, groups, terminal profile, and environment variables.

![Configure Project](resources/screenshots/configure-project.png)

## Features

- **Sidebar panel** — dedicated activity bar icon with a full project list
- **Groups** — organize projects into nested groups (e.g. `Work/Frontend`)
- **Tags** — create colored tags and filter projects by them
- **Favorites** — star projects to pin them to the top
- **Search** — combine words from project names, paths, tags, groups, and SSH hosts
- **SSH & Remote** — add remote projects and open them via SSH
- **Custom icons & emoji** — personalize each project with codicons or emoji
- **Open in Terminal** — launch a terminal at any project path with custom shell and environment variables
- **Sort by name or recency** — your choice, persisted across sessions

## Install

Search for **Projectify** in the VS Code Extensions marketplace, or:

```
ext install DevEmbers.projectify
```

## Usage

1. Click the folder-shaped **P** in the Activity Bar to open Projectify
2. Click **+** to add a project (local folder or SSH remote)
3. Hover over a project and use the gear icon to configure groups, tags, icons, and more
4. Click a project to open it — or use `Cmd+Alt+P` to focus the sidebar

## Keyboard Shortcuts

| Action           | macOS       | Windows/Linux |
| ---------------- | ----------- | ------------- |
| Focus Projectify | `Cmd+Alt+P` | `Ctrl+Alt+P`  |

Inside the sidebar, press `/` to focus search. Searching shows each result once, including projects inside collapsed groups. Press `Enter` to open the first match, or use `↑` and `↓` to choose a row. Use `Alt+Enter` to open a project in a new window. Press `F2` to rename a focused project or group.

## Settings

| Setting                    | Default         | Description                            |
| -------------------------- | --------------- | -------------------------------------- |
| `projectify.sortBy`        | `name`          | Sort by `name` or `recency`            |
| `projectify.openBehavior`  | `currentWindow` | `currentWindow`, `newWindow`, or `ask` |
| `projectify.showStatusBar` | `true`          | Show current project in the status bar |
