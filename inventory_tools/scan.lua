-- Craftoria 拠点在庫スキャナ（CC: Tweaked / Advanced Peripherals 対応）
-- 使い方:
--   1. 拠点のチェスト・樽・ドロワーコントローラー・AE2 ME Bridge 等と
--      有線モデム + ネットワークケーブルで接続した Computer にこのファイルを置く
--   2. Computer上で `scan` を実行（または `startup.lua` にして自動定期実行）
--   3. サーバーの world/computercraft/computer/<ID>/inventory.json に出力される

local totals = {}
local sources = {}

local function addItem(id, count, sourceName)
    if not id or not count or count <= 0 then return end
    totals[id] = (totals[id] or 0) + count
    sources[id] = sources[id] or {}
    sources[id][sourceName] = (sources[id][sourceName] or 0) + count
end

local names = peripheral.getNames()
local scannedCount = 0

for _, pName in ipairs(names) do
    local p = peripheral.wrap(pName)
    if p then
        -- 1. バニラチェスト / Sophisticated Storage / Functional Storage など一般インベントリ
        if type(p.list) == "function" then
            local ok, list = pcall(p.list)
            if ok and type(list) == "table" then
                scannedCount = scannedCount + 1
                for _, item in pairs(list) do
                    if item and item.name and item.count then
                        addItem(item.name, item.count, pName)
                    end
                end
            end
        -- 2. Advanced Peripherals: AE2 ME Bridge（デジタル倉庫全体）
        elseif type(p.listItems) == "function" then
            local ok, list = pcall(p.listItems)
            if ok and type(list) == "table" then
                scannedCount = scannedCount + 1
                for _, item in ipairs(list) do
                    if item and item.name and item.amount then
                        addItem(item.name, item.amount, "AE2_ME_Network")
                    end
                end
            end
        end
    end
end

local items = {}
for id, count in pairs(totals) do
    table.insert(items, { id = id, count = count })
end
table.sort(items, function(a, b) return a.count > b.count end)

local payload = {
    updated_at = os.date("%Y-%m-%d %H:%M:%S"),
    containers_scanned = scannedCount,
    unique_items = #items,
    items = items,
}

local f = fs.open("inventory.json", "w")
f.write(textutils.serialiseJSON(payload))
f.close()

print("Scan complete! Containers: " .. scannedCount .. ", Unique items: " .. #items)
print("Saved to inventory.json")
