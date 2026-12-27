import { eslintCompatPlugin } from '@oxlint/plugins'

import { apiClientContractsRule } from './rules/api-client-contracts.ts'
import { appSuspenseBoundaryRule } from './rules/app-suspense-boundary.ts'
import { backendBoundariesRule } from './rules/backend-boundaries.ts'
import { backendFileRolesRule } from './rules/backend-file-roles.ts'
import { backendImportPathsRule } from './rules/backend-import-paths.ts'
import { backendImportsRule } from './rules/backend-imports.ts'
import { buttonSizePropRule } from './rules/button-size-prop.ts'
import { clockBoundariesRule } from './rules/clock-boundaries.ts'
import { commentPolicyRule } from './rules/comment-policy.ts'
import { contextKeysRule } from './rules/context-keys.ts'
import { dateBoundariesRule } from './rules/date-boundaries.ts'
import { directoryNamesRule } from './rules/directory-names.ts'
import { domainIdentifiersRule } from './rules/domain-identifiers.ts'
import { domainVocabularyRule } from './rules/domain-vocabulary.ts'
import { effectLayersRule } from './rules/effect-layers.ts'
import { englishIdentifiersRule } from './rules/english-identifiers.ts'
import { errorDeclarationsRule } from './rules/error-declarations.ts'
import { fileRolesRule } from './rules/file-roles.ts'
import { flatSqlSelectsRule } from './rules/flat-sql-selects.ts'
import { formRevalidateLogicRule } from './rules/form-revalidate-logic.ts'
import { formSchemaLocationRule } from './rules/form-schema-location.ts'
import { hooksInHooksFolderRule } from './rules/hooks-in-hooks-folder.ts'
import { infiniteQueryNamesRule } from './rules/infinite-query-names.ts'
import { inlineContractValuesRule } from './rules/inline-contract-values.ts'
import { joinedLabelsRule } from './rules/joined-labels.ts'
import { justifiedTestIdsRule } from './rules/justified-test-ids.ts'
import { layerRegistrationRule } from './rules/layer-registration.ts'
import { listWrapperAboveSuspenseRule } from './rules/list-wrapper-above-suspense.ts'
import { lockingStatementsRule } from './rules/locking-statements.ts'
import { loggedValuesRule } from './rules/logged-values.ts'
import { mutationHookFilesRule } from './rules/mutation-hook-files.ts'
import { namedComponentPropsRule } from './rules/named-component-props.ts'
import { namedEventHandlersRule } from './rules/named-event-handlers.ts'
import { namespaceImportsRule } from './rules/namespace-imports.ts'
import { noDefectsInCoreRule } from './rules/no-defects-in-core.ts'
import { noFeaturePrefixRule } from './rules/no-feature-prefix.ts'
import { noFocusedTestsRule } from './rules/no-focused-tests.ts'
import { noForksOutsideBoundariesRule } from './rules/no-forks-outside-boundaries.ts'
import { noGlobalCleanupRule } from './rules/no-global-cleanup.ts'
import { noMagicNumbersRule } from './rules/no-magic-numbers.ts'
import { noMagicStringsRule } from './rules/no-magic-strings.ts'
import { noManualScopesRule } from './rules/no-manual-scopes.ts'
import { noPromisesInCoreRule } from './rules/no-promises-in-core.ts'
import { noRetriesOutsideBoundariesRule } from './rules/no-retries-outside-boundaries.ts'
import { noRuntimeOutsideBoundariesRule } from './rules/no-runtime-outside-boundaries.ts'
import { noSpreadRouteHooksRule } from './rules/no-spread-route-hooks.ts'
import { noSwallowedErrorsRule } from './rules/no-swallowed-errors.ts'
import { noTestDelaysRule } from './rules/no-test-delays.ts'
import { noTryCatchRule } from './rules/no-try-catch.ts'
import { noUncheckedValuesRule } from './rules/no-unchecked-values.ts'
import { noUuidV4Rule } from './rules/no-uuid-v4.ts'
import { operationNamesRule } from './rules/operation-names.ts'
import { pageSectionsRule } from './rules/page-sections.ts'
import { paginatedQueriesRule } from './rules/paginated-queries.ts'
import { paginatedResponseRule } from './rules/paginated-response.ts'
import { persistenceAdaptersRule } from './rules/persistence-adapters.ts'
import { portAccessRule } from './rules/port-access.ts'
import { preferCxRule } from './rules/prefer-cx.ts'
import { preferDurationRule } from './rules/prefer-duration.ts'
import { preferGapRule } from './rules/prefer-gap.ts'
import { publicExportsRule } from './rules/public-exports.ts'
import { pureDomainRule } from './rules/pure-domain.ts'
import { queriesReadOnlyRule } from './rules/queries-read-only.ts'
import { queriesWrapActionsRule } from './rules/queries-wrap-actions.ts'
import { queryKeysRule } from './rules/query-keys.ts'
import { requestSchemasRule } from './rules/request-schemas.ts'
import { routeHeadRule } from './rules/route-head.ts'
import { schemaDerivedTypesRule } from './rules/schema-derived-types.ts'
import { serviceVariableNamesRule } from './rules/service-variable-names.ts'
import { sharedFormattingRule } from './rules/shared-formatting.ts'
import { skippedTestIssueRule } from './rules/skipped-test-issue.ts'
import { spanNamesRule } from './rules/span-names.ts'
import { sqlTextRule } from './rules/sql-text.ts'
import { statementWritesRule } from './rules/statement-writes.ts'
import { tableOwnershipRule } from './rules/table-ownership.ts'
import { testAssertionsRule } from './rules/test-assertions.ts'
import { testPlacementRule } from './rules/test-placement.ts'
import { tracedBackendOperationsRule } from './rules/traced-backend-operations.ts'
import { transactionBoundariesRule } from './rules/transaction-boundaries.ts'
import { translatedTextRule } from './rules/translated-text.ts'
import { typedEffectFnParametersRule } from './rules/typed-effect-fn-parameters.ts'
import { typedSqlRule } from './rules/typed-sql.ts'
import { unitTestBoundariesRule } from './rules/unit-test-boundaries.ts'
import { writtenErrorMappingsRule } from './rules/written-error-mappings.ts'

const conventionsPlugin = eslintCompatPlugin({
  meta: { name: 'conventions' },
  rules: {
    'paginated-response': paginatedResponseRule,
    'inline-contract-values': inlineContractValuesRule,
    'comment-policy': commentPolicyRule,
    'context-keys': contextKeysRule,
    'query-keys': queryKeysRule,
    'infinite-query-names': infiniteQueryNamesRule,
    'named-component-props': namedComponentPropsRule,
    'prefer-gap': preferGapRule,
    'prefer-cx': preferCxRule,
    'page-sections': pageSectionsRule,
    'list-wrapper-above-suspense': listWrapperAboveSuspenseRule,
    'queries-read-only': queriesReadOnlyRule,
    'api-client-contracts': apiClientContractsRule,
    'backend-boundaries': backendBoundariesRule,
    'domain-identifiers': domainIdentifiersRule,
    'directory-names': directoryNamesRule,
    'domain-vocabulary': domainVocabularyRule,
    'transaction-boundaries': transactionBoundariesRule,
    'effect-layers': effectLayersRule,
    'layer-registration': layerRegistrationRule,
    'file-roles': fileRolesRule,
    'date-boundaries': dateBoundariesRule,
    'prefer-duration': preferDurationRule,
    'hooks-in-hooks-folder': hooksInHooksFolderRule,
    'mutation-hook-files': mutationHookFilesRule,
    'no-feature-prefix': noFeaturePrefixRule,
    'no-defects-in-core': noDefectsInCoreRule,
    'no-spread-route-hooks': noSpreadRouteHooksRule,
    'no-try-catch': noTryCatchRule,
    'no-uuid-v4': noUuidV4Rule,
    'typed-sql': typedSqlRule,
    'paginated-queries': paginatedQueriesRule,
    'port-access': portAccessRule,
    'persistence-adapters': persistenceAdaptersRule,
    'statement-writes': statementWritesRule,
    'typed-effect-fn-parameters': typedEffectFnParametersRule,
    'queries-wrap-actions': queriesWrapActionsRule,
    'request-schemas': requestSchemasRule,
    'traced-backend-operations': tracedBackendOperationsRule,
    'span-names': spanNamesRule,
    'flat-sql-selects': flatSqlSelectsRule,
    'service-variable-names': serviceVariableNamesRule,
    'named-event-handlers': namedEventHandlersRule,
    'translated-text': translatedTextRule,
    'route-head': routeHeadRule,
    'app-suspense-boundary': appSuspenseBoundaryRule,
    'shared-formatting': sharedFormattingRule,
    'english-identifiers': englishIdentifiersRule,
    'form-revalidate-logic': formRevalidateLogicRule,
    'justified-test-ids': justifiedTestIdsRule,
    'button-size-prop': buttonSizePropRule,
    'joined-labels': joinedLabelsRule,
    'no-magic-numbers': noMagicNumbersRule,
    'no-magic-strings': noMagicStringsRule,
    'form-schema-location': formSchemaLocationRule,
    'backend-file-roles': backendFileRolesRule,
    'backend-imports': backendImportsRule,
    'public-exports': publicExportsRule,
    'table-ownership': tableOwnershipRule,
    'backend-import-paths': backendImportPathsRule,
    'operation-names': operationNamesRule,
    'written-error-mappings': writtenErrorMappingsRule,
    'namespace-imports': namespaceImportsRule,
    'no-focused-tests': noFocusedTestsRule,
    'skipped-test-issue': skippedTestIssueRule,
    'test-assertions': testAssertionsRule,
    'no-test-delays': noTestDelaysRule,
    'no-global-cleanup': noGlobalCleanupRule,
    'unit-test-boundaries': unitTestBoundariesRule,
    'test-placement': testPlacementRule,
    'no-runtime-outside-boundaries': noRuntimeOutsideBoundariesRule,
    'no-promises-in-core': noPromisesInCoreRule,
    'no-retries-outside-boundaries': noRetriesOutsideBoundariesRule,
    'no-manual-scopes': noManualScopesRule,
    'clock-boundaries': clockBoundariesRule,
    'schema-derived-types': schemaDerivedTypesRule,
    'no-swallowed-errors': noSwallowedErrorsRule,
    'no-unchecked-values': noUncheckedValuesRule,
    'no-forks-outside-boundaries': noForksOutsideBoundariesRule,
    'error-declarations': errorDeclarationsRule,
    'locking-statements': lockingStatementsRule,
    'logged-values': loggedValuesRule,
    'pure-domain': pureDomainRule,
    'sql-text': sqlTextRule,
  },
})

export default conventionsPlugin
