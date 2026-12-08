import type { FlightPoint } from './utils/bricks-flight'

export type BricksFlight = {
  readonly id: number
  readonly from: FlightPoint
  readonly to: FlightPoint
  readonly shares: ReadonlyArray<number>
}

type BricksFlightState = {
  readonly flights: ReadonlyArray<BricksFlight>
  readonly landedBricks: Readonly<Record<number, ReadonlyArray<number>>>
  readonly heldTotal: number | null
}

export const BRICKS_FLIGHT_EVENT_NAME = 'bricks_flight_update'

const idleBricksFlight: BricksFlightState = { flights: [], landedBricks: {}, heldTotal: null }

let bricksFlight = idleBricksFlight
let lastFlightId = 0

const updateBricksFlight = (next: BricksFlightState) => {
  bricksFlight = next
  window.dispatchEvent(new Event(BRICKS_FLIGHT_EVENT_NAME))
}

const sharesTotal = (shares: ReadonlyArray<number>) =>
  shares.reduce((total, share) => total + share, 0)

const withoutFlight = (flightId: number): BricksFlightState => {
  const { [flightId]: _finished, ...landedBricks } = bricksFlight.landedBricks

  return {
    ...bricksFlight,
    flights: bricksFlight.flights.filter(({ id }) => id !== flightId),
    landedBricks,
  }
}

export const bricksFlightStore = {
  get: () => bricksFlight,
  idle: () => idleBricksFlight,
  launch: (flight: Omit<BricksFlight, 'id'>, totalWithEarned: number | null) => {
    lastFlightId += 1

    updateBricksFlight({
      ...bricksFlight,
      flights: [...bricksFlight.flights, { ...flight, id: lastFlightId }],
      heldTotal:
        bricksFlight.heldTotal ??
        (totalWithEarned === null ? null : totalWithEarned - sharesTotal(flight.shares)),
    })
  },
  land: (flightId: number, index: number) => {
    const flight = bricksFlight.flights.find(({ id }) => id === flightId)
    const share = flight?.shares[index]
    const landed = bricksFlight.landedBricks[flightId] ?? []

    if (flight === undefined || share === undefined || landed.includes(index)) {
      return
    }

    const heldTotal = bricksFlight.heldTotal === null ? null : bricksFlight.heldTotal + share

    const next =
      landed.length + 1 === flight.shares.length
        ? withoutFlight(flightId)
        : {
            ...bricksFlight,
            landedBricks: { ...bricksFlight.landedBricks, [flightId]: [...landed, index] },
          }

    updateBricksFlight(next.flights.length === 0 ? idleBricksFlight : { ...next, heldTotal })
  },
  clear: () => updateBricksFlight(idleBricksFlight),
}
