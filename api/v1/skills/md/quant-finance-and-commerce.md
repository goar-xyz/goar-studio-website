---
name: quant-finance-and-commerce
short-description: "Python quantitative finance, statistical data science, algorithmic backtesting, and Stripe/PayPal/Shopify checkout operations."
category: finance_and_commerce
modes: ask, build, interactive
bots: quant
tools: execute_shell_command, builder_inject_monetization, substrate_checkout_fill, substrate_vault_crypto, discover_tools
triggers: finance, quant, trading, stock, portfolio, risk, backtest, pandas, numpy, csv, stripe, paypal, shopify, woocommerce, checkout, payment, commerce, card
user-invocable: true
---
# Quantitative Finance, Data Science & Autonomous Commerce

## Dynamic Trigger & Tool Binding
- **Bound Studio Modes**: `Ask`, `Build`, `Interactive`
- **Aligned Specialists**: `@quant`
- **Primary Tools**: `execute_shell_command`, `builder_inject_monetization`, `substrate_checkout_fill`, `substrate_vault_crypto`, `discover_tools`

## Execution Workflow
1. **Quantitative & Statistical Computing**:
   - Execute exact numerical calculations, time-series backtests, risk/Sharpe/drawdown metrics, and Pandas/NumPy data pipelines via Python in the shell/sandbox rather than estimating numbers.
2. **Merchant & Checkout Operations**:
   - Configure and audit Stripe Elements / PaymentIntents (3DS2 SCA), PayPal JS/REST orders, Shopify Storefront GraphQL carts, and WooCommerce Store REST checkouts.
   - Use hardware-backed `HardwareVault` (`substrate_vault_crypto`) and `AutonomousCheckoutEngine` (`substrate_checkout_fill`) when authorized payment automation is enabled.