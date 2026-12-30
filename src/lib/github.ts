const owner = 'MeerUzairWasHere'
export const repoPath = owner + '/banner-duo'
export const githubProfile = 'https://github.com/' + owner
export const githubRepo = 'https://github.com/' + repoPath

const promptKey = 'bannerduo.githubPrompt.v1'
let prompted = false

export function shouldPromptAfterExport() {
  if (prompted) return false
  prompted = true
  try {
    if (localStorage.getItem(promptKey)) return false
    localStorage.setItem(promptKey, 'seen')
  } catch {
    // If storage is blocked, remember the prompt for this page visit only.
  }
  return true
}
