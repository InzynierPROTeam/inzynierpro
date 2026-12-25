import { apiModuleDependencies, legacyModules } from '../oxlint/architecture-policy.ts'

legacyModules.push(
  'scratch-catalogue',
  'scratch-drafts',
  'scratch-editorial',
  'scratch-intake',
  'scratch-profiles',
  'scratch-reset',
  'scratch-updates',
)

Object.assign(apiModuleDependencies, {
  'scratch-catalogue': ['learning-content', 'sources', 'staff'],
  'scratch-profiles': ['identity', 'gamification', 'preparation'],
  'scratch-reset': [
    'identity',
    'preparation',
    'learning',
    'written-study',
    'oral-study',
    'mock-exams',
  ],
})
