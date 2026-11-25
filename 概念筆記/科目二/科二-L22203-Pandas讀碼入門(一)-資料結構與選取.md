---
最後修正日期: 2026-11-25
類型: 概念筆記
科別: 科二
能力代碼: L22203
權重: S
狀態: 未讀
自測分數:
最後複習日期:
複習次數: 0
---

[[00-備考總覽|備考地圖]] > [[0-科目二-考點綜覽|科目二 戰略地圖]] > [[1-科二-L222-大數據處理技術|L222 大數據處理技術]]

## 📌 這篇在講什麼

科目二大約四分之一的題目是程式題，其中 Pandas 最多。題目只考讀得懂，不考寫得出來：給一段程式問跑完的結果，或給四種寫法問哪一個做得到。

這篇補讀碼需要的最低限度：表格的結構、怎麼從表裡取資料、型別轉換、缺失值、讀檔的兩個參數。範圍只收真題考過的寫法，權重 S 級，所有輸出都實際執行過。

---

## 📖 先懂概念

### 表格長什麼樣

Series 是一欄資料加上一組索引（index）。DataFrame 是多個 Series 併起來的一張表，共用同一組索引。

```python
df = pd.DataFrame({
    'name': ['Amy', 'Bob', 'Cindy', 'David', 'Emma'],
    'dept': ['Sales', 'Tech', 'Sales', 'Tech', 'HR'],
    'years': [3, 5, 2, 8, 6],
    'salary': [45000, 62000, 38000, 75000, 55000],
})
```

印出來時最左邊會多一排 `0 1 2 3 4`，那是自動產生的索引，不是資料。`df.shape` 是 `(5, 4)`，順序是（列數, 欄數）。`df.dtypes` 列出每一欄的型別：`years`、`salary` 是 `int64`，文字欄在舊版 pandas 顯示 `object`。

### 取資料的四種寫法

| 寫法 | 取到什麼 |
|:---|:---|
| `df['salary']` | 一欄，型別是 Series，`shape` 為 `(5,)` |
| `df[['salary']]` | 一張只有一欄的表，型別是 DataFrame，`shape` 為 `(5, 1)` |
| `df.loc[列標籤, 欄名]` | 用標籤定位 |
| `df.iloc[列位置, 欄位置]` | 用位置定位，從 0 開始數 |

中括號裡放字串得到 Series，放清單得到 DataFrame。

把 `name` 設成索引後，`.loc` 和 `.iloc` 的差別才看得出來：

```python
df2 = df.set_index('name')
df2.loc['Amy':'Cindy']   # 標籤切片：取到 Amy、Bob、Cindy，共 3 列
df2.iloc[0:2]            # 位置切片：取到 Amy、Bob，共 2 列
```

**`.loc` 的切片含尾，`.iloc` 的切片不含尾。** `.iloc` 和一般 Python 切片的規則相同。

取單一格時，`df2.loc['Bob', 'salary']` 和 `df2.iloc[1, 2]` 都是 `62000`。取一整列（`df2.loc['Bob']`）得到的 Series，`dtype` 是 `object`。原因是一列裡同時有文字和數字，而一個 Series 只能有一種型別。

### 布林索引

做法分兩步：先產生一整欄 True／False，再拿它去篩選。

```python
mask = df['salary'] > 50000     # 5 個布林值：False, True, False, True, True
df[mask]                        # 取到 Bob、David、Emma
```

篩完之後索引保留原本的 `1, 3, 4`，不會重新編成 `0, 1, 2`。

兩個條件要用 `&`，而且每個條件都要加括號：

```python
df[(df['salary'] > 40000) & (df['dept'] == 'Tech')]     # 正確，取到 Bob、David

df[(df['salary'] > 40000) and (df['dept'] == 'Tech')]
# ValueError: The truth value of a Series is ambiguous.

df[df['salary'] > 40000 & df['dept'] == 'Tech']
# TypeError: unsupported operand type(s) for &: 'int' and 'StringArray'

df['dept' == 'Tech']['salary'].sum()
# KeyError: False
```

- `and` 要求兩邊各自是單一的真或假，一整欄有 5 個值，pandas 無法判定。「或」用 `|`，「非」用 `~`，同樣不能用 `or`、`not`。
- `&` 的運算優先序比 `>`、`==` 高，不加括號會先算 `40000 & df['dept']`。
- `'dept' == 'Tech'` 是兩個字串在比較，結果是 `False`，整行變成 `df[False]`，pandas 找不到叫 `False` 的欄位。正確寫法是 `df[df['dept'] == 'Tech']['salary'].sum()`，結果 `137000`。

### 型別轉換

`astype(int)` 是把小數部分直接去掉（向 0 截斷），不是四捨五入：

| 寫法 | 2.9 | -1.7 | 3.5 | 2.5 | 行為 |
|:---|:---:|:---:|:---:|:---:|:---|
| `astype(int)` | 2 | -1 | 3 | 2 | 向 0 截斷 |
| `round().astype(int)` | 3 | -2 | 4 | 2 | 逢五取偶數，2.5 變成 2 |
| `np.floor()` | 2 | -2 | 3 | 2 | 向下取整 |

負數最能看出差別：`-1.7` 截斷是 `-1`，向下取整是 `-2`。

整數欄只要混進缺失值，就會變成浮點數：

```python
x = pd.Series([1, 2, None])     # 值變成 1.0, 2.0, NaN，dtype 是 float64
x.astype('Int64')               # 值是 1, 2, <NA>，dtype 是 Int64
x.astype('int64')               # IntCastingNaNError，x.astype(int) 也一樣
```

`Int64`（大寫 I）是可以容納缺失值的整數型別（nullable integer），缺失值顯示為 `<NA>`。小寫的 `int64` 和 `int` 遇到缺失值會拋例外。

### 缺失值

```python
n = pd.DataFrame({'name': ['Amy', 'Bob', 'Cindy', 'David'],
                  'years': [3, np.nan, 2, 8],
                  'salary': [45000, 62000, np.nan, np.nan]})
```

`isna()` 回傳一張同樣大小的 True／False 表；`isnull()` 是它的別名，結果完全相同。對布林值做 `.sum()` 時，True 算 1、False 算 0，所以：

| 寫法 | 結果 | 意思 |
|:---|:---|:---|
| `n.isna().sum()` | name 0、years 1、salary 2 | 每一欄缺幾個 |
| `n['salary'].count()` | 2 | 這一欄有值的筆數 |
| `n['salary'].notna().sum()` | 2 | 同上 |
| `n['salary'].notna().count()` | 4 | 布林值有幾個，等於總列數 |

`count()` 只跳過缺失值。`notna()` 產生的布林序列裡沒有缺失值，所以對它做 `count()` 一定得到總列數。要數幾個 True 用 `sum()`。

`describe()` 的 `count` 也是有值的筆數，而且以浮點數顯示：6 筆裡有 2 筆缺失，`describe()['count']` 是 `4.0`。

`median()`、`mean()` 計算時會跳過缺失值，不是把它當成 0。`pd.Series([10, 20, np.nan, 40, 50])` 的中位數是 `30.0`（用 10、20、40、50 算），所以 `fillna(中位數)` 補進去的是 `30.0`。把缺失值當 0 會算出中位數 `20.0`、平均數 `24.0`，都是錯的。

`dropna()` 刪除含缺失值的列。以上面的 `n` 為例：`n.dropna()` 是任一欄有缺就刪，剩 1 列；`n.dropna(subset=['years'])` 只看指定的欄，剩 3 列；`n.dropna(how='all')` 是整列全缺才刪，4 列都留下。

### 讀檔的兩個參數

`read_csv` 預設會自動推斷型別。編號欄的內容如果是 `001`、`002`，會被讀成整數 `1`、`2`，前面的 0 消失。加上 `dtype={'id': str}` 才會保留成 `'001'`、`'002'`。

`chunksize` 用在檔案太大、記憶體放不下的時候。加了它，回傳的不是 DataFrame，而是一個迭代器（`TextFileReader`），沒有 `.sum()` 可以呼叫，要用迴圈一塊一塊處理：

```python
total = 0
for chunk in pd.read_csv(f, chunksize=2):     # 檔案共 5 列
    total += chunk['amount'].sum()
```

5 列資料、每塊 2 列，會分成 3 塊，列數是 2、2、1。最後一塊不足量也會照常回傳。各塊的索引是 `[0, 1]`、`[2, 3]`、`[4]`，跨塊連續，不會每塊從 0 重來。迴圈結束後，變數 `chunk` 停在最後一塊，`len(chunk)` 是 1。

---

## 🎯 怎麼選

讀碼題先看程式實際會做什麼，再對選項。

| 看到這種寫法 | 實際結果 | 為什麼 |
|:---|:---|:---|
| `df['a']` 與 `df[['a']]` | 前者是 Series，後者是 DataFrame | 中括號裡是字串或清單 |
| `.loc['b':'d']` | 取到 b、c、d 共 3 列 | 標籤切片含尾 |
| `.iloc[1:3]` | 取到位置 1、2 共 2 列 | 位置切片不含尾 |
| `df[條件]` 之後的索引 | 保留原本的索引 | 篩選不會重新編號 |
| `(條件1) and (條件2)` | ValueError | 一整欄不能當成單一真假值 |
| `df[A > 1 & B == 2]` 沒有括號 | TypeError | `&` 的優先序比比較運算高 |
| `df['欄' == 值]` | KeyError: False | 兩個字串先比較，變成 `df[False]` |
| `astype(int)` 作用在小數 | 去掉小數部分 | 向 0 截斷，負數往 0 靠 |
| `astype('Int64')` | 整數與 `<NA>` 並存 | 大寫 I 是可容納缺失值的整數型別 |
| `astype('int64')` 或 `astype(int)` 遇到缺失值 | IntCastingNaNError | 一般整數型別放不下缺失值 |
| `notna().count()` | 總列數 | 布林序列沒有缺失值可以跳過 |
| `fillna(s.median())` | 補入跳過缺失值後算出的中位數 | 統計函式預設跳過缺失值 |
| 只有某一欄缺失才刪除該列 | `dropna(subset=['欄'])` | 直接 `dropna()` 會刪太多 |
| 編號前面的 0 不見了 | `read_csv(dtype={'欄': str})` | 預設會推斷成整數 |
| 檔案太大、記憶體不足 | `read_csv(chunksize=n)` 加迴圈 | 回傳迭代器；塊數是總列數除以 n 後無條件進位 |

---

## ⚠️ 容易選錯的地方

1. **把 `.loc` 的切片當成不含尾。** 題目同時出現 `.loc` 和 `.iloc` 的切片時，兩者取到的列數差 1。
2. **以為 `astype(int)` 是四捨五入。** 選項裡通常同時放截斷、四捨五入、向下取整三組數字，題目給負數就是在考這個差別。
3. **看到語法順眼就選。** `and`、少括號、`df['欄' == 值]` 都長得很合理，實際上都會拋例外。
4. **把 `count()` 當成總列數，或把 `notna().count()` 當成有值筆數。** 總列數是 `len()`；有值筆數是 `count()` 或 `notna().sum()`。
5. **以為 `chunksize` 會回傳 DataFrame，或以為不足量的最後一塊會被丟掉。**

---

## ✍️ 自測題

### 🟢 基礎題

**Q1.** 已知 `df = pd.DataFrame({'a': [1, 2], 'b': [3, 4]})`。關於 `df['a']` 與 `df[['a']]` 的敘述，何者正確？
(A) 兩者都回傳 Series，內容完全相同
(B) `df['a']` 回傳 Series（shape 為 `(2,)`），`df[['a']]` 回傳 DataFrame（shape 為 `(2, 1)`）
(C) `df['a']` 回傳 DataFrame，`df[['a']]` 回傳 Series
(D) `df[['a']]` 會拋出 KeyError，因為欄名不該用清單包起來
<details><summary>詳解</summary>

<strong>答案</strong>：B
<strong>解析</strong>：中括號裡放字串回傳 Series，放清單回傳 DataFrame。(D) 錯在用清單取欄是合法寫法，取多欄 `df[['a', 'b']]` 就是這樣寫。
<strong>依據</strong>：實跑驗證：`df['a']` 為 Series、shape `(2,)`；`df[['a']]` 為 DataFrame、shape `(2, 1)`

</details>

**Q2.** 已知 `s` 的索引依序為 `a, b, c, d, e`（共 5 列）。`s.loc['b':'d']` 與 `s.iloc[1:3]` 各取到幾列？
(A) 3 與 3
(B) 2 與 2
(C) 3 與 2
(D) 2 與 3
<details><summary>詳解</summary>

<strong>答案</strong>：C
<strong>解析</strong>：`.loc` 是標籤切片，含尾，取到 b、c、d。`.iloc` 是位置切片，不含尾，取到位置 1、2。
<strong>依據</strong>：實跑驗證：長度分別為 3 與 2

</details>

**Q3.** 執行下列程式，結果會有幾列？
```python
t = pd.DataFrame({'x': [1, 5, 9], 'y': ['p', 'q', 'p']})
t[(t['x'] > 2) & (t['y'] == 'p')]
```
(A) 0 列
(B) 1 列
(C) 2 列
(D) 3 列
<details><summary>詳解</summary>

<strong>答案</strong>：B
<strong>解析</strong>：第 0 列 x 不大於 2；第 1 列 y 不是 p；只有第 2 列（x=9、y=p）兩個條件都成立。結果的索引仍是 2，不會重新編號。
<strong>依據</strong>：實跑驗證：結果 1 列，索引為 `[2]`

</details>

**Q4.** 某資料集的 `age` 欄有缺失值。`df['age'].isna().sum()` 的回傳值代表什麼？
(A) 缺失值佔該欄的百分比
(B) 該欄缺失值的個數
(C) 該欄非缺失值的個數
(D) 一個與原欄同長度的 True/False 序列
<details><summary>詳解</summary>

<strong>答案</strong>：B
<strong>解析</strong>：`isna()` 先產生同長度的布林序列，也就是 (D) 描述的中間結果；再用 `.sum()` 把 True 當 1 加總，得到缺失個數。(C) 是 `notna().sum()`。(A) 還要再除以總列數。
<strong>依據</strong>：實跑驗證：5 筆中缺 2 筆時，`isna().sum()` 為 2、`notna().sum()` 為 3｜📜 114-2 科二 Q43、Q48、Q49（`isna`／`isnull` 相關）

</details>

**Q5.** 一份 CSV 的 `member_id` 欄內容為 `001`、`002`、`003`。直接用 `pd.read_csv(path)` 讀取，`member_id` 會變成什麼？
(A) 維持字串 `'001'`、`'002'`、`'003'`
(B) 被推斷為整數 1、2、3，前面的 0 消失
(C) 讀取失敗並拋出 ValueError
(D) 變成 `Int64` 型別並保留前面的 0
<details><summary>詳解</summary>

<strong>答案</strong>：B
<strong>解析</strong>：`read_csv` 預設自動推斷型別，內容全是數字就讀成 `int64`。要保留前面的 0，寫 `pd.read_csv(path, dtype={'member_id': str})`。會員編號、郵遞區號這類代碼不該做算術，應該當成文字。
<strong>依據</strong>：實跑驗證：預設讀成 `[1, 2, 3]`、dtype `int64`｜📜 115-1 科二 Q12、Q41（`read_csv` 參數）

</details>

### 🔴 進階題

**Q6.** 下列哪一種寫法無法篩選出「salary 大於 40000 且 dept 等於 Tech」的列？
(A) `df[(df['salary'] > 40000) & (df['dept'] == 'Tech')]`
(B) `df[df['salary'].gt(40000) & df['dept'].eq('Tech')]`
(C) `df[(df['salary'] > 40000) and (df['dept'] == 'Tech')]`
(D) 先 `m1 = df['salary'] > 40000`、`m2 = df['dept'] == 'Tech'`，再 `df[m1 & m2]`
<details><summary>詳解</summary>

<strong>答案</strong>：C
<strong>解析</strong>：反向題。(C) 用 `and`，會拋 `ValueError: The truth value of a Series is ambiguous`，因為一整欄無法當成單一真假值。(A)(B)(D) 都取到 Bob、David。
<strong>依據</strong>：實跑驗證：(A)(B)(D) 結果為 `['Bob', 'David']`，(C) 拋 ValueError

</details>

**Q7.** 執行 `pd.Series([2.9, -1.7, 3.5]).astype(int)`，結果為何？
(A) `[3, -2, 4]`
(B) `[2, -1, 3]`
(C) `[2, -2, 3]`
(D) `[3, -1, 4]`
<details><summary>詳解</summary>

<strong>答案</strong>：B
<strong>解析</strong>：`astype(int)` 向 0 截斷。(A) 是先 `round()` 再轉整數的結果。(C) 是 `np.floor()` 向下取整的結果，差別在 `-1.7`：截斷是 `-1`，向下取整是 `-2`。
<strong>依據</strong>：實跑驗證：`astype(int)` 為 `[2, -1, 3]`、`round().astype(int)` 為 `[3, -2, 4]`、`np.floor()` 為 `[2, -2, 3]`｜📜 114-2 科二 Q44（`astype`）

</details>

**Q8.** 某整數欄含有缺失值，工程師希望保留整數型別，同時容納缺失值。設該欄為 `s`，下列何者可達成？
(A) `s.astype('int64')`
(B) `s.astype(int)`
(C) `s.astype('Int64')`
(D) `s.astype('float64')`
<details><summary>詳解</summary>

<strong>答案</strong>：C
<strong>解析</strong>：`Int64`（大寫 I）是可容納缺失值的整數型別，結果是 `[1, 2, <NA>]`。(A)(B) 遇到缺失值會拋 IntCastingNaNError。(D) 可以容納缺失值，但整數變成 `1.0`、`2.0`，不符合保留整數型別。
<strong>依據</strong>：實跑驗證：(A)(B) 拋 IntCastingNaNError，(C) dtype 為 `Int64`，(D) 為 `[1.0, 2.0, nan]`｜📜 114-2 科二 Q44

</details>

**Q9.** 對 `s = pd.Series([10, 20, np.nan, 40, 50])` 執行 `s.fillna(s.median())`，原本缺失的位置會被填入什麼值？
(A) 0
(B) 20.0
(C) 30.0
(D) 24.0
<details><summary>詳解</summary>

<strong>答案</strong>：C
<strong>解析</strong>：`median()` 跳過缺失值，用 10、20、40、50 計算，得 (20+40)/2 = 30.0。(B) 是把缺失值當 0 之後的中位數。(D) 是把缺失值當 0 之後的平均數。(A) 誤以為 `fillna` 預設補 0，實際上不給參數會拋 TypeError。
<strong>依據</strong>：實跑驗證：填補後為 `[10.0, 20.0, 30.0, 40.0, 50.0]`；缺失值補 0 後中位數 20.0、平均數 24.0｜📜 114-2 科二 Q44（`fillna`）

</details>

**Q10.** 一份 CSV 共 7 列資料（不含標題），執行 `pd.read_csv(f, chunksize=3)`。下列敘述何者正確？
(A) 回傳一個含 7 列的 DataFrame，只是內部分成 3 塊儲存
(B) 回傳一個迭代器，依序取出 3 列、3 列、1 列，共 3 塊
(C) 回傳一個迭代器，每塊固定 3 列，不足 3 列的最後一列會被捨棄
(D) 回傳 DataFrame，可直接對它呼叫 `.sum()` 做全表聚合
<details><summary>詳解</summary>

<strong>答案</strong>：B
<strong>解析</strong>：回傳的是 `TextFileReader` 迭代器，不是 DataFrame，也沒有 `.sum()`，所以 (A)(D) 錯。最後一塊不足量會照常回傳，資料不會遺失，所以 (C) 錯。塊數是 7 除以 3 無條件進位，等於 3。
<strong>依據</strong>：實跑驗證：型別 `TextFileReader`、沒有 `sum` 屬性、各塊列數 `[3, 3, 1]`｜📜 115-1 科二 Q12、Q41

</details>

---

## 🔗 關聯

- 所屬模組：[[1-科二-L222-大數據處理技術]]
- 真題考過的 API 清單：[[01-考點權重表]]（第二節）
- 相關概念（本範例庫未收錄，建檔後可互連）：Pandas 讀碼入門(二) 聚合與合併（`groupby`、`merge`、`value_counts`）、Pandas 讀碼入門(三) 第二層陷阱、sklearn 讀碼入門

---

## 📚 出處與真題

**驗證環境**

- 本篇所有程式碼輸出與 10 題自測的答案，都以 Python 3.14.5、pandas 3.1.1、numpy 2.5.5 實際執行確認。
- pandas 3.x 的文字欄 dtype 顯示為 `str`，1.x／2.x 顯示為 `object`，意思相同。考題若出現 `object`，就是文字欄。
- 少括號那一行的錯誤訊息裡的 `'StringArray'` 是 3.x 的字樣；1.x／2.x 沒有實跑，型別名稱可能不同。
- ⚠️ 官方學習指引沒有教 Pandas 的 API 用法。本篇內容的依據是真題考過的寫法與實跑結果。

**真題足跡**（題號取自 [[01-考點權重表]] 第二節的 API 盤點）

| 題號 | 考到的寫法 |
|:---|:---|
| 📜 114-2 科二 Q2、Q43、Q48、Q49 | `describe()`、`isna()`／`isnull()`、`info()`、欄位為何是 float64 |
| 📜 114-2 科二 Q44 | `fillna()` 搭配平均數、中位數；`astype(int)` 與 `astype('Int64')` |
| 📜 115-1 科二 Q12、Q41 | `read_csv()` 的 `chunksize`、`dtype` 等參數 |
| 📜 115-1 科二 Q45、Q46 | 布林索引（搭配聚合） |

---

## ⚠️ 實戰失分紀錄

（由 error-note skill 追加）
