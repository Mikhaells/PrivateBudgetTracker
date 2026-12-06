export function remoteChangedSinceSync({ remoteModifiedTime, knownModifiedTime, remoteFileId, knownFileId }) {
  if (!remoteFileId || !knownFileId) return false
  if (remoteFileId !== knownFileId) return true
  if (!remoteModifiedTime || !knownModifiedTime) return false
  return (Date.parse(remoteModifiedTime) || 0) > (Date.parse(knownModifiedTime) || 0) + 1000
}
