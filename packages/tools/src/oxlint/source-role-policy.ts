export const featureFileRoles = ['actions', 'validation', 'utils', 'types', 'config', 'stores']

export const featureFolderRoles = [
  ...featureFileRoles,
  'components',
  'hooks',
  'lib',
  'providers',
  'styles',
  'assets',
  'test',
]

export const frontendFolderRoles = [
  'components',
  'hooks',
  'utils',
  'types',
  'lib',
  'config',
  'stores',
  'providers',
  'styles',
  'assets',
  'test',
  'features',
  'layout',
  'routes',
]

export const contractFileRoles = ['api', 'requests', 'responses', 'errors']
export const contractFolderRoles = ['requests', 'responses', 'errors', 'endpoints']
export const queryFileRoles = ['keys', 'queries']
export const queryFolderRoles = ['queries']

export const apiLayerRoles = {
  domain: {
    pattern: /^(?:[a-z0-9-]+\.(?:model|rules|event)|(?:[a-z0-9-]+\.)?errors)\.ts$/,
    description: '<concept>.model.ts, .rules.ts, .event.ts and [<topic>.]errors.ts',
  },
  application: {
    pattern:
      /^(?:[a-z0-9-]+\.(command|query|policy|reader|repository|service|port|queue|projection|transaction|job|event-handler)|(?:[a-z0-9-]+\.)?errors)\.ts$/,
    description:
      '<concept>.command.ts, .query.ts, .policy.ts, .reader.ts, .repository.ts, .service.ts, .port.ts, .queue.ts, .projection.ts, .transaction.ts, .job.ts, .event-handler.ts and [<topic>.]errors.ts',
  },
  infrastructure: {
    pattern:
      /^[a-z0-9-]+\.(?:(reader|repository|port|client)\.(postgres|http|redis|file|auth|s3)|(statements)\.postgres)\.ts$/,
    description:
      '<concept>.<reader|repository|port|client>.<postgres|http|redis|file|auth|s3>.ts and <concept>.statements.postgres.ts',
  },
  http: {
    pattern: /^(?:[a-z0-9-]+\.)?(?:handlers|mappers|errors)\.ts$/,
    description: '[<topic>.]handlers.ts, [<topic>.]mappers.ts and [<topic>.]errors.ts',
  },
}

export const apiFileRole = (path: string) => {
  const name = (path.split('/').at(-1) ?? '').replace(/\.[cm]?[jt]s$/, '') + '.ts'
  const adapter = apiLayerRoles.infrastructure.pattern.exec(name)
  const application = apiLayerRoles.application.pattern.exec(name)
  const role = adapter?.[1] ?? adapter?.[3] ?? application?.[1]
  const driver = adapter?.[2] ?? (adapter?.[3] ? 'postgres' : undefined)

  return { role, driver, adapter: driver !== undefined && role !== 'statements' }
}
