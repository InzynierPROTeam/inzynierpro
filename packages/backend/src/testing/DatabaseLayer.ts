import { databaseLayerFromConfig } from '~backend/database/DatabaseLayer.js'

const testDatabaseConnections = 5

export const testDatabaseLayer = databaseLayerFromConfig(testDatabaseConnections)
