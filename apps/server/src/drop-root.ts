// Like the wedding image and most images for home servers: the container
// starts as root, gives the data and backup folders to PUID:PGID (default
// 99:100, Unraid's nobody:users, owner of appdata) and drops root for good.
// So any mounted folder works, even one Docker just created as root or one
// copied from the Mac. Started with --user, or outside Docker, it does nothing.
import { chownSync, lstatSync, mkdirSync, readdirSync } from 'node:fs'
import path from 'node:path'

export type Owner = { uid: number; gid: number }

export function ownerFromEnv(env: NodeJS.ProcessEnv = process.env): Owner {
  const uid = Number(env.PUID || 99)
  const gid = Number(env.PGID || 100)
  if (!Number.isInteger(uid) || uid < 0 || !Number.isInteger(gid) || gid < 0) {
    throw new Error(
      `PUID and PGID must be numbers, got "${env.PUID}" and "${env.PGID}"`,
    )
  }
  return { uid, gid }
}

// Gives the folder and everything in it to owner, skipping what is already
// theirs. Links are changed themselves, never what they point to.
function chownTree(dir: string, { uid, gid }: Owner) {
  const stat = lstatSync(dir)
  if (stat.uid !== uid || stat.gid !== gid) chownSync(dir, uid, gid)
  if (!stat.isDirectory()) return
  for (const name of readdirSync(dir))
    chownTree(path.join(dir, name), { uid, gid })
}

// Returns who the server runs as from now on, or null when it was not root.
export function dropRoot(dirs: string[], owner: Owner): Owner | null {
  if (process.getuid?.() !== 0) return null
  for (const dir of dirs) {
    mkdirSync(dir, { recursive: true })
    try {
      chownTree(dir, owner)
    } catch (error) {
      // Some network shares do not allow chown; writing will say if it matters.
      console.warn(
        `Could not hand ${dir} to ${owner.uid}:${owner.gid}: ${String(error)}`,
      )
    }
  }
  process.setgroups?.([owner.gid])
  process.setgid?.(owner.gid)
  process.setuid?.(owner.uid)
  return owner
}
