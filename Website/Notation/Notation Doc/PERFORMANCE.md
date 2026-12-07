# Notation Engine performance

Measured: 2026-12-07T14:31:43.631Z
Node: v24.22.3

Budgets are milliseconds for one operation after one warm-up, using the median of three runs.
A run over budget fails the benchmark command; no compliance is claimed without this measurement.

| Size | Events | Serialize | Timeline | Geometry | Layout | SVG | Consistency |
|---|---:|---:|---:|---:|---:|---:|---:|
| small | 32 | 0.5 ms | 0.4 ms | 0.3 ms | 0.1 ms | 0.5 ms | 0.5 ms |
| medium | 1600 | 10.7 ms | 2.7 ms | 3.8 ms | 0.1 ms | 42.1 ms | 4.1 ms |
| large | 6400 | 40.3 ms | 5.8 ms | 2.8 ms | 0.1 ms | 209.5 ms | 10.4 ms |

## Budgets

| Size | Serialize | Timeline | Geometry | Layout | SVG | Consistency |
|---|---:|---:|---:|---:|---:|---:|
| small | 20 ms | 30 ms | 50 ms | 30 ms | 150 ms | 100 ms |
| medium | 100 ms | 300 ms | 500 ms | 200 ms | 2000 ms | 1000 ms |
| large | 500 ms | 1500 ms | 2500 ms | 1000 ms | 10000 ms | 5000 ms |

Result: within budget.
