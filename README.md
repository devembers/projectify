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

Keep projects in nested groups and pin favorites to the top. Select **Open** to see projects across windows or **Favorites** to see just your pinned projects. Use **Compact Rows** in the view toolbar to hide details. Projectify also follows VS Code’s layout density, theme, and view header preferences.

![Groups View](resources/screenshots/groups.png)

## Tags

Choose one or more tags to see projects with any of those tags. Combine tags with a search or the **Open** filter. Expand **Manage tags** to add, recolor, rename, or delete a tag.

![Tags View](resources/screenshots/tags.png)

## Remote

Select an SSH host to connect in a new window. Hover over a host or focus it with the keyboard to show its actions. On touch screens, actions stay visible. Click its path to change the starting folder, or use the reset arrow to return to the default. Use **+** beside a connection to save a project on that host. You can also type an SSH alias or hostname directly in **Add Project**.

To remove a connection, click the trash icon beside the host and confirm **Remove**. The connection and its listed aliases move to **Removed**, where you can **Restore** them later. Your SSH config, saved paths, and projects stay intact. Use **Open SSH config** to edit the underlying file yourself.

![Remote connections](resources/screenshots/remote.png)

## Configure

Customize a project’s icon, emoji, tags, group, and location. Local projects also support a shell path and environment variables for **Open in Terminal**.

![Configure Project](resources/screenshots/configure-project.png)

## Features

- **Sidebar panel** — dedicated activity bar icon with a full project list
- **Groups** — organize projects into nested groups (e.g. `Work/Frontend`)
- **Tags** — create colored tags and filter projects by them
- **Favorites** — star projects to pin them to the top
- **Search** — combine words from project names, paths, tags, groups, and SSH hosts
- **SSH & Remote** — add remote projects and open them via SSH
- **Custom icons & emoji** — personalize each project with codicons or emoji
- **Open in Terminal** — launch a terminal in a local project with a custom shell and environment variables
- **Sort by name or recency** — your choice, persisted across sessions

## Install

Search for **Projectify** in the VS Code Extensions marketplace, or:

```
ext install DevEmbers.projectify
```

## Usage

1. Click the folder-shaped **P** in the Activity Bar to open Projectify
2. Click **+** in the Projectify title bar to add a local folder or SSH project
3. Hover over a project or focus it with the keyboard and use the gear icon to configure groups, tags, icons, and more
4. Click a project to open it, or use **More actions** (…) to copy its path, rename it, or remove it from Projectify
5. Use **Projectify** commands in the Command Palette to switch projects, manage tags, and open settings

## Keyboard Shortcuts

| Action           | macOS       | Windows/Linux |
| ---------------- | ----------- | ------------- |
| Focus Projectify | `Cmd+Alt+P` | `Ctrl+Alt+P`  |

Inside the sidebar, press `/` to focus search. Searching shows each result once, including projects inside collapsed groups. Press `Enter` to open the first match, or use `↑` and `↓` to choose a row. Use `Alt+Enter` to open a project in a new window. Press `F2` to rename a focused project or group. In the Remote view, `Enter` connects to the first matching host when you have a search query.

## Settings

| Setting                    | Default         | Description                            |
| -------------------------- | --------------- | -------------------------------------- |
| `projectify.sortBy`        | `name`          | Sort by `name` or `recency`            |
| `projectify.openBehavior`  | `currentWindow` | `currentWindow`, `newWindow`, or `ask` |
| `projectify.showStatusBar` | `true`          | Show current project in the status bar |
