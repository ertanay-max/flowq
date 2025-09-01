# SCHEMA MISMATCH ANALYSIS

## External API Fields (48 columns)
- stoK_KODU (not stok_kodu)
- stoK_ADI (not stok_adi)
- kaT1, kaT2, kaT3, kaT4, kaT5 (categories - NOT in our DB)
- eldekI_MIKTAR (not miktar)
- usD_MALIYET (USD cost - NOT in our DB)
- soN_ALISTAN_GECEN_GUN (days since last purchase - NOT in our DB)
- envanteR_360, envanteR_240, envanteR_120, envanteR_90, envanteR_60, envanteR_45, envanteR_30
- cirO_3_AY_ONCE, kaR_3_AY_ONCE (3 months ago revenue/profit)
- sipariS_ISTANBUL, sipariS_ANKARA, sipariS_GAZIANTEP
- stoK_ISTANBUL, stoK_ANKARA, stoK_GAZIANTEP

## Our Database Fields (limited)
- id, stok_kodu, stok_adi, miktar, fiyat, created_at, updated_at
- Missing 40+ fields from API

## Solution
Display RAW API data directly without transformation

## Implementation
- Created /raw-data page to display all 48 API columns
- External API controller returns unmodified data
- Preserves Turkish field names and mixed case formatting
- Shows time-based metrics, location data, and categories not in DB