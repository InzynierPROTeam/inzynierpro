import type { Context, ESTree, Scope, Variable } from '@oxlint/plugins'
import { Predicate } from 'effect'

export type Outcome = 'whole' | 'partition' | undefined

const reifying = new Set(['exit', 'option', 'result'])
const replacing = new Set(['as', 'asVoid'])
const sequencing = new Set(['andThen', 'flatMap', 'map'])
const reading = new Set([...sequencing, 'match', 'matchEffect', 'tap'])
const observing = new Set(['tap', 'tapCause', 'tapError'])
const collecting = new Set(['all', 'forEach'])
const functionMakers = new Set(['fn', 'fnUntraced', 'fnUntracedEager'])
const generators = new Set([...functionMakers, 'gen'])
const iterating = new Set(['filter', 'findFirst', 'forEach', 'partition', 'validate'])
const runners = new Set(['perform', 'run', 'withTransaction'])
const failuresIndex = 1
const performedIndex = 2

const preserving = new Set([
  'annotateLogs',
  'annotateLogsScoped',
  'annotateSpans',
  'catch',
  'catchCause',
  'catchCauseFilter',
  'catchCauseIf',
  'catchDefect',
  'catchEager',
  'catchFilter',
  'catchIf',
  'catchReason',
  'catchReasons',
  'catchTag',
  'catchTags',
  'delay',
  'ensuring',
  'interruptible',
  'mapError',
  'onError',
  'onExit',
  'onInterrupt',
  'orDie',
  'provide',
  'provideContext',
  'provideService',
  'provideServiceEffect',
  'retry',
  'retryOrElse',
  'scoped',
  'tap',
  'tapCause',
  'tapDefect',
  'tapError',
  'timeout',
  'uninterruptible',
  'updateService',
  'when',
  'withConcurrency',
  'withLogSpan',
  'withParentSpan',
  'withSpan',
  'withSpanScoped',
  'withTracer',
])

type Handler = ESTree.ArrowFunctionExpression | ESTree.Function

export const isFunction = (node: ESTree.Node): node is Handler =>
  node.type === 'ArrowFunctionExpression' ||
  node.type === 'FunctionExpression' ||
  node.type === 'FunctionDeclaration'

const returns = (node: ESTree.Node): ReadonlyArray<ESTree.Node> => {
  switch (node.type) {
    case 'ReturnStatement':
      return node.argument === null ? [] : [node.argument]
    case 'BlockStatement':
      return node.body.flatMap(returns)
    case 'IfStatement':
      return [node.consequent, node.alternate].flatMap(branch =>
        branch === null ? [] : returns(branch),
      )
    case 'SwitchStatement':
      return node.cases.flatMap(entry => entry.consequent.flatMap(returns))
    case 'TryStatement':
      return [node.block, node.handler?.body, node.finalizer].flatMap(block =>
        block === null || block === undefined ? [] : returns(block),
      )
    case 'ForStatement':
    case 'ForInStatement':
    case 'ForOfStatement':
    case 'WhileStatement':
    case 'DoWhileStatement':
      return returns(node.body)
    default:
      return []
  }
}

const results = (handler: Handler): ReadonlyArray<ESTree.Node> => {
  if (handler.body === null) {
    return []
  }

  return handler.body.type === 'BlockStatement' ? returns(handler.body) : [handler.body]
}

const option = (node: ESTree.CallExpression, name: string) =>
  node.arguments
    .flatMap(argument => (argument.type === 'ObjectExpression' ? argument.properties : []))
    .flatMap(property =>
      property.type === 'Property' &&
      property.key.type === 'Identifier' &&
      property.key.name === name
        ? [property.value]
        : [],
    )[0]

const collected = (node: ESTree.Node | ESTree.SpreadElement | undefined) => {
  if (node?.type === 'ArrayExpression') {
    return node.elements.flatMap(element =>
      element === null || element.type === 'SpreadElement' ? [] : [element],
    )
  }

  return node?.type === 'ObjectExpression'
    ? node.properties.flatMap(property => (property.type === 'Property' ? [property.value] : []))
    : []
}

const pipeline = (node: ESTree.CallExpression) => {
  const { callee } = node

  if (
    callee.type === 'MemberExpression' &&
    callee.property.type === 'Identifier' &&
    callee.property.name === 'pipe'
  ) {
    return [callee.object, ...node.arguments]
  }

  return callee.type === 'Identifier' && callee.name === 'pipe' ? node.arguments : undefined
}

type Options = {
  readonly context: Context
  readonly effectMember: (node: ESTree.Node) => string | undefined
  readonly resolved: (node: ESTree.Node) => ESTree.Node
  readonly reports: (node: ESTree.Node) => boolean
}

export const unreadFailures = ({ context, effectMember, resolved, reports }: Options) => {
  const followed = new Set<ESTree.Node>()

  const memberOf = (step: ESTree.Node) =>
    effectMember(step.type === 'CallExpression' ? step.callee : step)

  const runnerOf = (node: ESTree.Node) =>
    node.type === 'MemberExpression' &&
    node.property.type === 'Identifier' &&
    runners.has(node.property.name)
      ? node.property.name
      : undefined

  const isStep = (node: ESTree.CallExpression) => {
    const { parent } = node

    if (parent.type !== 'CallExpression' || !parent.arguments.includes(node)) {
      return false
    }

    const piped = pipeline(parent)

    if (piped !== undefined) {
      return piped[0] !== node
    }

    const made = parent.callee.type === 'CallExpression' ? parent.callee.callee : parent.callee

    return generators.has(effectMember(made) ?? '') && parent.arguments[0] !== node
  }

  const madeFunction = (node: ESTree.Node) => {
    if (node.type !== 'CallExpression') {
      return
    }

    const maker = node.callee.type === 'CallExpression' ? node.callee.callee : node.callee
    const [body] = node.arguments

    return functionMakers.has(effectMember(maker) ?? '') &&
      body !== undefined &&
      body.type !== 'SpreadElement' &&
      isFunction(body)
      ? { body, pipeables: node.arguments.slice(1) }
      : undefined
  }

  const isDataLast = (node: ESTree.Node) =>
    node.type === 'CallExpression' &&
    iterating.has(effectMember(node.callee) ?? '') &&
    (node.arguments.length === 1 || node.arguments[1]?.type === 'ObjectExpression')

  const variableOf = (node: ESTree.Node & { readonly name: string }) => {
    let scope: Scope | null = context.sourceCode.getScope(node)

    while (scope !== null) {
      const variable = scope.set.get(node.name)

      if (variable !== undefined) {
        return variable
      }

      scope = scope.upper
    }
  }

  const reads = (variable: Variable) =>
    variable.references.filter(reference => !reference.init).map(reference => reference.identifier)

  const isSuccessOnly = ({ parent }: ESTree.Node) =>
    parent?.type === 'MemberExpression' &&
    parent.computed &&
    parent.property.type === 'Literal' &&
    parent.property.value !== failuresIndex

  const isRead = (variable: Variable, outcome: Outcome) =>
    reads(variable).some(identifier => outcome !== 'partition' || !isSuccessOnly(identifier))

  const bindsFailures = (
    pattern: ESTree.Node | null | undefined,
    declaring: ESTree.Node,
    outcome: Outcome,
  ): boolean => {
    if (pattern === null || pattern === undefined) {
      return false
    }

    if (pattern.type === 'ArrayPattern' && outcome === 'partition') {
      return bindsFailures(pattern.elements[failuresIndex], declaring, 'whole')
    }

    return context.sourceCode
      .getDeclaredVariables(declaring)
      .filter(variable =>
        variable.defs.some(({ name }) => name.start >= pattern.start && name.end <= pattern.end),
      )
      .some(variable => isRead(variable, outcome))
  }

  const passedOn = (node: ESTree.Node): Outcome => {
    if (node.type === 'YieldExpression') {
      return node.argument === null ? undefined : outcomeOf(node.argument)
    }

    if (node.type !== 'Identifier') {
      return
    }

    const variable = variableOf(node)
    const [definition] = variable?.defs ?? []
    const declarator = definition?.node

    if (
      declarator?.type !== 'VariableDeclarator' ||
      declarator.init?.type !== 'YieldExpression' ||
      declarator.id.type !== 'Identifier' ||
      !reads(variable!).every(identifier => identifier.parent?.type === 'ReturnStatement')
    ) {
      return
    }

    return passedOn(declarator.init)
  }

  const resultOf = (node: ESTree.Node | ESTree.SpreadElement | undefined): Outcome => {
    if (node === undefined || node.type === 'SpreadElement') {
      return
    }

    const made = madeFunction(node)

    if (made !== undefined) {
      return made.pipeables.reduce<Outcome>(apply, resultOf(made.body))
    }

    const handler = resolved(node)

    if (followed.has(handler)) {
      return
    }

    if (isFunction(handler)) {
      followed.add(handler)

      const generator = handler.type !== 'ArrowFunctionExpression' && handler.generator

      const [outcome] = results(handler).flatMap(
        result => (generator ? passedOn(result) : outcomeOf(result)) ?? [],
      )

      followed.delete(handler)

      return outcome
    }

    return reifying.has(effectMember(handler) ?? '') ? 'whole' : undefined
  }

  const consumes = (handler: ESTree.Node, outcome: Outcome) => {
    const resolvedHandler = madeFunction(handler)?.body ?? resolved(handler)

    if (isDataLast(resolvedHandler)) {
      return true
    }

    if (!isFunction(resolvedHandler)) {
      return memberOf(resolvedHandler) === undefined && outcomeOf(resolvedHandler) === undefined
    }

    return bindsFailures(resolvedHandler.params[0], resolvedHandler, outcome)
  }

  const isHandedTo = (next: ESTree.Node | ESTree.SpreadElement | undefined, outcome: Outcome) =>
    next !== undefined &&
    next.type !== 'SpreadElement' &&
    (next.type === 'Identifier' || isFunction(next)) &&
    consumes(next, outcome)

  const replaces = (outcome: Outcome, step: ESTree.Node | ESTree.SpreadElement) => {
    if (outcome === undefined || step.type === 'SpreadElement') {
      return false
    }

    const member = memberOf(step)

    if (member !== undefined && replacing.has(member)) {
      return true
    }

    const next = step.type === 'CallExpression' ? step.arguments.at(-1) : undefined

    return (
      member !== undefined &&
      sequencing.has(member) &&
      next !== undefined &&
      next.type !== 'SpreadElement' &&
      !reports(next) &&
      !consumes(next, outcome)
    )
  }

  const apply = (outcome: Outcome, step: ESTree.Node | ESTree.SpreadElement): Outcome => {
    if (step.type === 'SpreadElement') {
      return
    }

    if (runnerOf(step) !== undefined) {
      return outcome
    }

    const member = memberOf(step)

    if (member !== undefined && reifying.has(member)) {
      return 'whole'
    }

    if (step.type !== 'CallExpression' || member === undefined) {
      return preserving.has(member ?? '') ? outcome : undefined
    }

    if (member === 'partition' || collecting.has(member)) {
      return called(step)
    }

    const next = step.arguments.at(-1)

    if (sequencing.has(member)) {
      if (next === undefined || next.type === 'SpreadElement') {
        return
      }

      return isFunction(resolved(next)) ? resultOf(next) : (outcomeOf(next) ?? resultOf(next))
    }

    if (!preserving.has(member)) {
      return
    }

    return member === 'tap' && isHandedTo(next, outcome) ? undefined : outcome
  }

  const collects = (node: ESTree.CallExpression) => {
    if (effectMember(node.callee) === 'forEach') {
      return node.arguments.slice(0, 2).some(argument => resultOf(argument) !== undefined)
    }

    const mode = option(node, 'mode')

    if (mode?.type === 'Literal' && Predicate.isString(mode.value) && mode.value !== 'default') {
      return true
    }

    const effects = collected(node.arguments[0])

    return effects.length > 0 && effects.every(effect => outcomeOf(effect) !== undefined)
  }

  const isDiscarding = (node: ESTree.CallExpression) => {
    const discard = option(node, 'discard')

    return discard?.type === 'Literal' && discard.value === true
  }

  const dataFirst = (node: ESTree.CallExpression) => {
    const member = effectMember(node.callee)
    const [first] = node.arguments
    const known = member !== undefined && [preserving, replacing, reading].some(s => s.has(member))

    return known && !isStep(node) && first !== undefined && first.type !== 'SpreadElement'
      ? first
      : undefined
  }

  const called = (node: ESTree.CallExpression): Outcome => {
    if (madeFunction(node.callee) !== undefined) {
      return resultOf(node.callee)
    }

    const run = runnerOf(node.callee)

    if (run !== undefined) {
      const argument = node.arguments[run === 'perform' ? performedIndex : 0]

      return argument === undefined || argument.type === 'SpreadElement'
        ? undefined
        : outcomeOf(argument)
    }

    const member = effectMember(node.callee)

    if (member === undefined) {
      return
    }

    if (reifying.has(member)) {
      return 'whole'
    }

    if (member === 'partition') {
      return 'partition'
    }

    if (collecting.has(member)) {
      return !isDiscarding(node) && collects(node) ? 'whole' : undefined
    }

    if (member === 'gen' || member === 'suspend') {
      return resultOf(node.arguments.at(-1))
    }

    const source = dataFirst(node)

    return source === undefined ? undefined : apply(outcomeOf(source), node)
  }

  const outcomeOf = (node: ESTree.Node): Outcome => {
    if (node.type === 'ConditionalExpression') {
      return outcomeOf(node.consequent) ?? outcomeOf(node.alternate)
    }

    if (node.type !== 'CallExpression') {
      return
    }

    const steps = pipeline(node)

    if (steps === undefined) {
      return called(node)
    }

    const [source, ...rest] = steps

    return rest.reduce<Outcome>(
      apply,
      source === undefined || source.type === 'SpreadElement' ? undefined : outcomeOf(source),
    )
  }

  const dropsAt = (node: ESTree.CallExpression) => {
    const member = effectMember(node.callee)
    const steps = pipeline(node)

    if (steps !== undefined) {
      const [source, ...rest] = steps

      let outcome =
        source === undefined || source.type === 'SpreadElement' ? undefined : outcomeOf(source)

      for (const step of rest) {
        if (replaces(outcome, step)) {
          return true
        }

        outcome = apply(outcome, step)
      }

      return false
    }

    if (member !== undefined && collecting.has(member)) {
      return isDiscarding(node) && collects(node)
    }

    if (member !== undefined && observing.has(member)) {
      const next = node.arguments.at(-1)

      return next !== undefined && (resultOf(next) ?? outcomeOf(next)) !== undefined
    }

    const source = dataFirst(node)

    return source !== undefined && replaces(outcomeOf(source), node)
  }

  const leavesUnread = (node: ESTree.VariableDeclarator) => {
    const { id, init } = node

    if (init?.type !== 'YieldExpression' || init.argument === null) {
      return false
    }

    const outcome = outcomeOf(init.argument)

    return outcome !== undefined && !bindsFailures(id, node, outcome)
  }

  return { dropsAt, leavesUnread, outcomeOf }
}
