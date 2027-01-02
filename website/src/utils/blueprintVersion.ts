import {
  blueprintsContext,
  changelogsContext,
  jsonContext,
} from './libraryContexts'

type ReleaseVersions = { versions: string[]; latestVersion: string }

/**
 * Validate that a physical YAML exists for this version
 */
export function hasBlueprintYaml(
  category: string,
  id: string,
  library: string,
  release: string,
  version: string,
): boolean {
  try {
    blueprintsContext(
      `./${category}/${id}/${library}/${release}/${version}/${id}.yaml`,
    )
    return true
  } catch {
    return false
  }
}
/**
 * Loads and extracts versions from changelog.json (release-level),
 * filtered to versions that have a physical YAML.
 */
export function loadReleaseVersions(
  category: string,
  id: string,
  library: string,
  release: string,
): ReleaseVersions | null {
  try {
    const parsed = changelogsContext(
      `./${category}/${id}/${library}/${release}/changelog.json`,
    ) as unknown as Array<{ date: string }>
    if (!parsed || parsed.length === 0) {
      return null
    }
    const versions = parsed
      .map((entry) => entry.date)
      .filter((v) => hasBlueprintYaml(category, id, library, release, v))
      .sort((a, b) => b.localeCompare(a))
    if (versions.length === 0) return null
    // "latest" is decided once, by the generator (newest active version).
    let preferred: string | undefined
    try {
      preferred = (
        jsonContext(
          `./${category}/${id}/${library}/${release}/release.json`,
        ) as { latest_version?: string }
      ).latest_version
    } catch {
      // Preserve the newest physical version fallback if metadata is absent.
    }
    return {
      versions,
      latestVersion:
        preferred && versions.includes(preferred) ? preferred : versions[0],
    }
  } catch {
    return null
  }
}
/** An explicit valid query wins; otherwise honor only this release's dated route. */
export function resolveReleaseVersion(
  result: ReleaseVersions,
  pathname: string,
  search: string,
  releasePath: string,
): string {
  const query = new URLSearchParams(search).get('version')
  if (query === 'latest') return result.latestVersion
  if (query && result.versions.includes(query)) return query

  const prefix = releasePath.replace(/\/$/, '') + '/'
  const path = pathname.replace(/\/$/, '')
  const dated = path.startsWith(prefix) ? path.slice(prefix.length) : ''
  return result.versions.includes(dated) ? dated : result.latestVersion
}
