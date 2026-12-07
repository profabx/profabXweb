# 品牌材料与来源

新增 FDM 材料：eSUN 易生 TPE-83A、鑫博川 PEBA 90A/85A/80A、拓竹 TPU 85A、Inslogic PC-ABS。不替换已有通用 TPU/PEBA，保留已有订单材料 ID 与价格。新牌号没有获授权的加工费率，不从淘宝线材零售价反推制造单价，也不继承其他硬度的费率，报价仍需人工核定。

官网数据：
- eSUN TPE-83A 密度 1.14 g/cm³，喷嘴 220–250°C，热床 45–60°C。https://www.esun3d.com/elastic-tpe-83a-product
- Bambu TPU 85A TDS V1.0 密度 1.18 g/cm³（ISO 1183），喷嘴 200–250°C，热床 30–35°C，喷嘴直径 0.6/0.8mm；干燥参考热风烘箱 70°C 8h。https://store.bblcdn.eu/s8/default/7b6892a53de543c2a357415aff537f49/Bambu_TPU_85A_Technical_Data_Sheet_a7233668-497b-487f-af8a-3adb49fafaa1.pdf
- Inslogic PC-ABS 密度 1.08 g/cm³（ISO 1183），喷嘴 260–280°C，热床 100–110°C；103°C 为 0.45MPa 载荷下热变形温度，不能当作长期使用温度。https://www.inslogic3d.com/products/inslogic-pc-abs-filament ，官方 TDS：https://cdn.shopify.com/s/files/1/0822/8611/7163/files/Inslogic_PC-ABS_Filament_Technical_Data_Sheet_TDS.pdf?v=1749562395

鑫博川：已搜索官网和淘宝渠道，找到 PEBA90A/85A/80A 商品线索及展商介绍 https://formnextasia.gymf.com.cn/news/77131 ，但未取得可独立核验的店铺/官网密度数据。按用户提供“XBC PEBA系列耗材性能测试数据”截图暂录 90A=1.02、85A=0.98、80A=0.88。截图行名为打印体密度，单位写 g/m3，与数值量级不符；按 g/cm³ 作为待确认打印体参考输入，非已核验原料真密度。菜单资料及估重区均标注待确认，不把电商聚合页当作密度证据。

UI：材料切换自动设置相应厂商，下拉厂商补齐 eSUN/鑫博川/Inslogic，保留已有和历史选项。折叠资料显示参考打印参数、来源链接或待确认说明；不自动修改实际切片配置。

验证：256 项测试通过；公开/管理版分别选择六种新材料，核对厂商同步、参考重量、官方链接和未核验说明。新材料没有制造费率时不生成免费自动报价。
