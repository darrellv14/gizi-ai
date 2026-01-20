/**
 * Sadar Body - Agents Index
 * Export all agents from single entry point
 */

const routerAgent = require('./routerAgent');
const foodAnalysisAgent = require('./foodAnalysisAgent');
const trackingAgent = require('./trackingAgent');
const consultationAgent = require('./consultationAgent');
const budgetAgent = require('./budgetAgent');
const fridgeAgent = require('./fridgeAgent');
const labelAgent = require('./labelAgent');
const reportAgent = require('./reportAgent');

module.exports = {
  routerAgent,
  foodAnalysisAgent,
  trackingAgent,
  consultationAgent,
  budgetAgent,
  fridgeAgent,
  labelAgent,
  reportAgent,
};
