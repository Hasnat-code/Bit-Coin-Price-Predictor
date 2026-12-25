// Master cryptocurrency directory extracted from CryptocurrencyData.csv
// Sorted with top ranked coins first, plus top 24h gainers & losers so Market Movers match live behavior.

export const COINS_DATA = [
  { rank: 1, name: 'Bitcoin', symbol: 'BTC', price: 36456.94, h1: 0.4, h24: -1.7, d7: 1.0, d30: 18.4, volume24h: 22801222945 },
  { rank: 2, name: 'Ethereum', symbol: 'ETH', price: 2027.6, h1: 0.5, h24: 1.4, d7: 1.0, d30: 20.7, volume24h: 26845710464 },
  { rank: 3, name: 'Tether', symbol: 'USDT', price: 1.0, h1: 0.1, h24: -0.3, d7: -0.1, d30: -0.1, volume24h: 47122466339 },
  { rank: 4, name: 'BNB', symbol: 'BNB', price: 231.63, h1: -0.1, h24: -12.6, d7: -8.0, d30: 5.4, volume24h: 3715265116 },
  { rank: 5, name: 'XRP', symbol: 'XRP', price: 0.59, h1: 0.1, h24: -1.9, d7: -6.9, d30: 12.1, volume24h: 1339890506 },
  { rank: 6, name: 'USDC', symbol: 'USDC', price: 1.0, h1: 0.0, h24: -0.4, d7: 0.0, d30: 0.0, volume24h: 16458242430 },
  { rank: 7, name: 'Solana', symbol: 'SOL', price: 54.97, h1: 0.6, h24: -0.6, d7: -11.4, d30: 87.9, volume24h: 2374980324 },
  { rank: 8, name: 'Lido Staked Ether', symbol: 'STETH', price: 2023.81, h1: 0.4, h24: 1.5, d7: 0.9, d30: 20.7, volume24h: 17625537 },
  { rank: 9, name: 'Cardano', symbol: 'ADA', price: 0.37, h1: 0.1, h24: -1.6, d7: 0.7, d30: 40.1, volume24h: 373277046 },
  { rank: 10, name: 'Dogecoin', symbol: 'DOGE', price: 0.07, h1: 0.1, h24: -2.3, d7: 0.1, d30: 14.9, volume24h: 957225658 },
  { rank: 11, name: 'TRON', symbol: 'TRX', price: 0.1, h1: 0.4, h24: -0.9, d7: -4.2, d30: 10.5, volume24h: 702105088 },
  { rank: 12, name: 'Toncoin', symbol: 'TON', price: 2.39, h1: 0.9, h24: 0.4, d7: 4.1, d30: 10.9, volume24h: 27257580 },
  { rank: 13, name: 'Chainlink', symbol: 'LINK', price: 14.26, h1: 0.3, h24: -0.4, d7: -3.5, d30: 40.0, volume24h: 926388873 },
  { rank: 14, name: 'Avalanche', symbol: 'AVAX', price: 20.08, h1: 0.5, h24: -6.5, d7: 2.9, d30: 100.9, volume24h: 1061106290 },
  { rank: 15, name: 'Polygon', symbol: 'MATIC', price: 0.76, h1: 0.5, h24: -1.6, d7: -15.7, d30: 25.1, volume24h: 711370306 },
  { rank: 16, name: 'Polkadot', symbol: 'DOT', price: 5.09, h1: 0.5, h24: -1.6, d7: -5.9, d30: 26.4, volume24h: 271357711 },
  { rank: 17, name: 'Wrapped Bitcoin', symbol: 'WBTC', price: 36410.06, h1: 0.4, h24: -1.4, d7: 1.1, d30: 18.2, volume24h: 309567762 },
  { rank: 18, name: 'Dai', symbol: 'DAI', price: 1.0, h1: -0.1, h24: -0.4, d7: -0.1, d30: -0.4, volume24h: 315871456 },
  { rank: 19, name: 'Litecoin', symbol: 'LTC', price: 67.37, h1: -0.1, h24: -3.8, d7: -6.4, d30: 1.9, volume24h: 447880362 },
  { rank: 21, name: 'Bitcoin Cash', symbol: 'BCH', price: 219.26, h1: 0.0, h24: -5.9, d7: -5.7, d30: -10.0, volume24h: 197348486 },
  { rank: 22, name: 'Uniswap', symbol: 'UNI', price: 5.56, h1: 1.5, h24: 10.1, d7: 6.5, d30: 31.8, volume24h: 324382183 },
  { rank: 23, name: 'LEO Token', symbol: 'LEO', price: 3.98, h1: -0.1, h24: 1.1, d7: -1.1, d30: 2.8, volume24h: 1301722 },
  { rank: 24, name: 'OKB', symbol: 'OKB', price: 57.04, h1: 0.1, h24: 1.8, d7: -3.3, d30: 29.0, volume24h: 49303991 },
  { rank: 26, name: 'Stellar', symbol: 'XLM', price: 0.12, h1: 0.1, h24: -1.2, d7: -2.7, d30: 3.8, volume24h: 74835772 },
  { rank: 27, name: 'Monero', symbol: 'XMR', price: 162.5, h1: 0.3, h24: -1.1, d7: -0.9, d30: 1.9, volume24h: 102088968 },
  { rank: 28, name: 'Kaspa', symbol: 'KAS', price: 0.13, h1: -0.5, h24: 2.0, d7: 17.2, d30: 156.0, volume24h: 113449358 },
  { rank: 29, name: 'Ethereum Classic', symbol: 'ETC', price: 18.63, h1: 0.3, h24: -2.4, d7: -3.5, d30: 17.7, volume24h: 167115878 },
  { rank: 30, name: 'Cosmos Hub', symbol: 'ATOM', price: 8.62, h1: 0.5, h24: -2.7, d7: -9.0, d30: 28.7, volume24h: 210105658 },
  { rank: 32, name: 'Lido DAO', symbol: 'LDO', price: 2.48, h1: 1.9, h24: 4.0, d7: -0.1, d30: 40.2, volume24h: 106146291 },
  { rank: 33, name: 'Filecoin', symbol: 'FIL', price: 4.37, h1: 0.0, h24: -3.7, d7: -14.3, d30: 25.9, volume24h: 201698294 },
  { rank: 35, name: 'Aptos', symbol: 'APT', price: 7.16, h1: 0.3, h24: -1.0, d7: -6.0, d30: 20.8, volume24h: 137618187 },
  { rank: 36, name: 'Internet Computer', symbol: 'ICP', price: 4.26, h1: 0.3, h24: -1.6, d7: -5.4, d30: 28.8, volume24h: 48796544 },
  { rank: 37, name: 'NEAR Protocol', symbol: 'NEAR', price: 1.8, h1: 0.0, h24: -6.6, d7: 8.4, d30: 69.5, volume24h: 300672386 },
  { rank: 39, name: 'THORChain', symbol: 'RUNE', price: 5.8, h1: 0.9, h24: 8.2, d7: -0.2, d30: 191.9, volume24h: 832767166 },
  { rank: 40, name: 'Immutable', symbol: 'IMX', price: 1.33, h1: 0.7, h24: 1.0, d7: 14.4, d30: 122.0, volume24h: 831069420 },
  { rank: 41, name: 'Optimism', symbol: 'OP', price: 1.71, h1: 1.0, h24: 0.9, d7: -7.5, d30: 33.1, volume24h: 145187244 },
  { rank: 44, name: 'Quant', symbol: 'QNT', price: 98.04, h1: 0.0, h24: -1.4, d7: -4.7, d30: 5.5, volume24h: 31347588 },
  { rank: 45, name: 'Bittensor', symbol: 'TAO', price: 244.18, h1: -1.1, h24: 4.5, d7: 60.8, d30: 381.9, volume24h: 17665641 },
  { rank: 46, name: 'Aave', symbol: 'AAVE', price: 92.53, h1: -0.6, h24: 4.3, d7: -1.0, d30: 11.0, volume24h: 169071815 },
  { rank: 47, name: 'Maker', symbol: 'MKR', price: 1469.55, h1: 0.8, h24: 1.3, d7: 3.3, d30: -3.4, volume24h: 134212928 },
  { rank: 48, name: 'Injective', symbol: 'INJ', price: 15.63, h1: 0.7, h24: 0.7, d7: -5.6, d30: 51.2, volume24h: 101870789 },
  { rank: 49, name: 'The Graph', symbol: 'GRT', price: 0.14, h1: 1.3, h24: 3.9, d7: 7.9, d30: 61.7, volume24h: 100683146 },
  { rank: 50, name: 'Arbitrum', symbol: 'ARB', price: 1.0, h1: 0.2, h24: -1.9, d7: -10.8, d30: 19.0, volume24h: 330572699 },
  { rank: 51, name: 'Render', symbol: 'RNDR', price: 3.26, h1: 0.1, h24: -4.7, d7: 31.4, d30: 61.6, volume24h: 193668334 },
  { rank: 53, name: 'Synthetix Network', symbol: 'SNX', price: 3.43, h1: 0.0, h24: 5.2, d7: 25.4, d30: 56.6, volume24h: 234273155 },
  { rank: 54, name: 'MultiversX', symbol: 'EGLD', price: 42.35, h1: 0.5, h24: -1.4, d7: -9.7, d30: 55.3, volume24h: 35420729 },
  { rank: 55, name: 'Algorand', symbol: 'ALGO', price: 0.13, h1: 0.3, h24: -3.3, d7: -6.8, d30: 36.7, volume24h: 68159573 },
  { rank: 61, name: 'Celestia', symbol: 'TIA', price: 5.67, h1: -1.3, h24: 3.0, d7: -9.9, d30: 0.0, volume24h: 277779060 },
  { rank: 76, name: 'GALA', symbol: 'GALA', price: 0.02, h1: 0.4, h24: -7.6, d7: -0.5, d30: 68.4, volume24h: 957729823 },
  { rank: 77, name: 'Klaytn', symbol: 'KLAY', price: 0.19, h1: -1.8, h24: 8.4, d7: 14.9, d30: 55.3, volume24h: 37282005 },
  { rank: 78, name: 'Pyth Network', symbol: 'PYTH', price: 0.42, h1: 5.4, h24: 25.8, d7: 0.0, d30: 0.0, volume24h: 182645148 },
  { rank: 80, name: 'dYdX', symbol: 'ETHDYDX', price: 3.39, h1: -0.5, h24: 12.7, d7: -17.4, d30: 65.2, volume24h: 650791208 },
  { rank: 81, name: 'Radix', symbol: 'XRD', price: 0.06, h1: 0.1, h24: 10.0, d7: 31.2, d30: 36.4, volume24h: 4720693 },
  { rank: 88, name: 'Blur', symbol: 'BLUR', price: 0.51, h1: 10.6, h24: 36.4, d7: 43.2, d30: 175.4, volume24h: 296654526 },
  { rank: 90, name: 'PancakeSwap', symbol: 'CAKE', price: 2.36, h1: 0.4, h24: -9.1, d7: -11.6, d30: 105.5, volume24h: 218610934 },
  { rank: 96, name: 'Sui', symbol: 'SUI', price: 0.53, h1: 1.2, h24: -1.2, d7: -9.9, d30: 33.6, volume24h: 89479970 },
  { rank: 98, name: 'Arweave', symbol: 'AR', price: 7.75, h1: 1.1, h24: -0.5, d7: 3.9, d30: 85.4, volume24h: 21507079 }
];

export function getTopGainers(coins = COINS_DATA, n = 5) {
  return [...coins].sort((a, b) => b.h24 - a.h24).slice(0, n);
}

export function getTopLosers(coins = COINS_DATA, n = 5) {
  return [...coins].sort((a, b) => a.h24 - b.h24).slice(0, n);
}
