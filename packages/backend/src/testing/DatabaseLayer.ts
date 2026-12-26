import { databaseLayerFromConfig } from '~backend/runtime/database/DatabaseLayer.js'

const testDatabaseConnections = 5

export const testDatabaseLayer = databaseLayerFromConfig(testDatabaseConnections)
