# 《错误博物馆》资产来源与许可

核查日期：2026-11-30。所有下列第三方资产均已随项目本地保存；本文件随构建复制到 `dist/ASSET_LICENSES.md`，可在部署地址 `/ASSET_LICENSES.md` 直接访问。案例页的来源区与历史图片灯箱提供可点击的来源与许可链接；3D 展厅内的画框铭牌以文字标注作者与许可，完整来源与许可条文以本文件及对应案例页为准。新增历史图片中，展品 7–8 的六张 JPG 与既有两张 JPG 保留原格式，其余历史图片转换为最长边 1600 像素的 WebP。格式转换与等比缩放不改变其原始史实含义；各图是否裁切及改动情况在下方逐条注明。

## 3D 模型与 PBR 材质

| 资产 | 本地路径 | 作者／机构 | 许可 | 原始页面 | 使用说明 |
|---|---|---|---|---|---|
| Victorian Covered Market Hall | `public/assets/models/victorian-hall/market-hall.glb` | 3DAssets.dev | CC0 | https://3dassets.dev/assets/indoor-market-hall-and-traders-covered-m-3aaa6199-starter-scene | 完整模块化铁构大厅；保留砖墙、铸铁柱、屋架、采光顶、入口拱、时钟、长椅与绿植，剔除市场摊位和货物；运行时正确反量化并按材质合批 |
| ArmChair_01 | `public/assets/models/arm-chair-01/` | Kirill Sannikov／Poly Haven | CC0 | https://polyhaven.com/a/ArmChair_01 | 完整 glTF、几何缓冲与贴图；5626 个三角面；当前加载 1K glTF 与贴图（本地另存 2K 版本，但未被引用）；展品 07 招生办公室的扶手椅（仅加载失败时回退为简化座椅，不随画质切换） |
| Gothic Cabinet 01 | `public/assets/models/GothicCabinet_01/` | Kirill Sannikov／Poly Haven | CC0 | https://polyhaven.com/a/GothicCabinet_01 | 12170 个三角面；2K WebP；高／均衡画质的展柜雕刻下部构件 |
| Hanging Picture Frame 02 | `public/assets/models/hanging_picture_frame_02/` | James Ray Cock／Poly Haven | CC0 | https://polyhaven.com/a/hanging_picture_frame_02 | 3678 个三角面；高画质 2K、低画质 1K WebP；以本地历史图片替换原画芯 |
| Fancy Picture Frame 02 | `public/assets/models/fancy_picture_frame_02/` | Rob Tuytel（扫描与绘画）、Rico Cilliers（建模）／Poly Haven | CC0 | https://polyhaven.com/a/fancy_picture_frame_02 | 35102 个三角面；2K WebP；仅高／均衡画质作为侧墙装饰油画 |
| Gothic Statue | `public/assets/models/gothic_statue/` | Benny Weimer／Poly Haven | CC0 | https://polyhaven.com/a/gothic_statue | 27739 个三角面；2K WebP；仅高／均衡画质的尽端雕塑 |
| Wood Floor | `src/assets/textures/wood_floor_*_1k.webp` | Dimitrios Savva／Poly Haven | CC0 | https://polyhaven.com/a/wood_floor | 颜色、OpenGL 法线、粗糙度；1K WebP |
| Plastered Wall 04 | `src/assets/textures/plastered_wall_04_*_1k.webp` | Rob Tuytel／Poly Haven | CC0 | https://polyhaven.com/a/plastered_wall_04 | 颜色、OpenGL 法线、粗糙度；1K WebP |
| Brick Wall 001 | `src/assets/textures/brick_wall_001_*` | Rob Tuytel（处理）、Dimitrios Savva（摄影）／Poly Haven | CC0 | https://polyhaven.com/a/brick_wall_001 | 颜色、OpenGL 法线、粗糙度；高画质 2K、低画质 1K WebP；按建筑世界坐标生成盒式 UV，避免无 UV 资产贴图拉伸 |
| Concrete Floor 02 | `src/assets/textures/concrete_floor_02_*` | Rob Tuytel／Poly Haven | CC0 | https://polyhaven.com/a/concrete_floor_02 | 颜色、OpenGL 法线、粗糙度；高画质 2K、低画质 1K WebP；石材地面世界坐标盒式 UV |
| Marble 01 | `src/assets/textures/marble_01_*` | Rob Tuytel／Poly Haven | CC0 | https://polyhaven.com/a/marble_01 | 颜色、OpenGL 法线、粗糙度、AO、高度；高画质 2K、低画质 1K WebP |
| Sandstone Cracks | `src/assets/textures/sandstone_cracks_*` | Dimitrios Savva／Poly Haven | CC0 | https://polyhaven.com/a/sandstone_cracks | 颜色、OpenGL 法线、粗糙度、AO、高度；高画质 2K、低画质 1K WebP |
| Old Military Crate | `public/assets/models/old-military-crate/` | Kirill Sannikov／Poly Haven | CC0 | https://polyhaven.com/a/old_military_crate | 完整 glTF、几何缓冲与贴图；运行时只保留单只木箱并剔除布卷与第二只箱；高／均衡画质的票箱展品 |
| School Chair 01 | `public/assets/models/polyhaven/SchoolChair_01/` | Ethan Place／Poly Haven | CC0 | https://polyhaven.com/a/SchoolChair_01 | 完整 glTF、几何缓冲与贴图；5072 三角面；1K 贴图；运行时仅缩放、旋转与摆放，不改网格；展品 03 实验隔间、04 阅片室与 05 重复实验场景的座椅（低画质回退为简化座椅） |
| Desk Lamp Arm 01 | `public/assets/models/polyhaven/desk_lamp_arm_01/` | Kuutti Siitonen（建模与贴图）、Yann Kervran（绑定）／Poly Haven | CC0 | https://polyhaven.com/a/desk_lamp_arm_01 | 完整 glTF、几何缓冲与贴图；24102 三角面；1K 贴图；仅缩放与摆放，不驱动绑定；展品 05 阅片台阅读灯（低画质回退为简化台灯）与展品 07 办公桌台灯（仅加载失败时回退） |
| Binder Notebook | `public/assets/models/polyhaven/binder_notebook/` | DaDrood／Poly Haven | CC0 | https://polyhaven.com/a/binder_notebook | 完整 glTF、几何缓冲与贴图；18077 三角面；1K 贴图；同时含闭合与摊开两种状态，运行时按需隐藏其中一组；展品 05 档案夹（低画质回退为简化档案夹）、展品 07 桌面档案夹与展品 08 床尾病历夹（仅加载失败时回退） |
| Wooden Bowl 01 | `public/assets/models/polyhaven/wooden_bowl_01/` | Oliver Harries／Poly Haven | CC0 | https://polyhaven.com/a/wooden_bowl_01 | 完整 glTF、几何缓冲与贴图；14122 三角面；1K 贴图；仅缩放与摆放；展品 06 柜台上的木质托盘（低画质回退为简化木碗） |
| Velour Velvet | `src/assets/textures/velvet-*.webp` | colormass（摄影）、Rico Cilliers（处理）／Poly Haven | CC0 | https://polyhaven.com/a/velour_velvet | 颜色、OpenGL 法线、粗糙度；本地为 1024×986 WebP（取 1K 原图转码并等比缩放）；展品 03 实验隔间幕布（低画质改用纯色材质）；展品 07 桌面深绿绒布台毯与桌下暗红地毯；展品 08 深色绒布台毯与低画质回退病床的绒毯 |
| Wood Table Worn | `src/assets/textures/walnut-*.webp` | Dimitrios Savva（摄影）、Rico Cilliers（处理）／Poly Haven | CC0 | https://polyhaven.com/a/wood_table_worn | 颜色、OpenGL 法线、粗糙度；取 1K 原图转 WebP 并等比缩放；代码中以 `walnut-*` 命名并按胡桃色着色；展品 03–06 的实验台、阅片桌、档案柜与巧克力柜台；展品 07 低画质或加载失败时的程序化办公桌；展品 08 的靠背椅与洗手台（含低画质回退） |
| Metal Office Desk | `public/assets/models/polyhaven/metal_office_desk/` | Ulan Cabanilla／Poly Haven | CC0 | https://polyhaven.com/a/metal_office_desk | 完整 glTF、几何缓冲与贴图；6,898 三角面；1K 贴图转 512 WebP；展品 07 招生办公室主桌（低画质回退为程序化胡桃木桌） |
| Old Bed Frame | `public/assets/models/polyhaven/old_bed_frame/` | Luca B／Poly Haven | CC0 | https://polyhaven.com/a/old_bed_frame | 完整 glTF、几何缓冲与贴图；49,990 三角面；1K 贴图转 512 WebP；展品 08 两张钢制产科病床的床架（源站材质标注为钢／金属，非铸铁；低画质或加载失败回退为程序化铁床；床垫、床单、毯与枕的几何由代码生成，织物 PBR 见下表） |
| Painted Wooden Chair 02 | `public/assets/models/polyhaven/painted_wooden_chair_02/` | Kirill Sannikov／Poly Haven | CC0 | https://polyhaven.com/a/painted_wooden_chair_02 | 完整 glTF、几何缓冲与贴图；1,246 三角面；1K 贴图转 512 WebP；展品 08 梯背木椅（低画质回退为程序化木椅） |
| Vintage Wooden Drawer 01 | `public/assets/models/polyhaven/vintage_wooden_drawer_01/` | James Ray Cock／Poly Haven | CC0 | https://polyhaven.com/a/vintage_wooden_drawer_01 | 完整 glTF、几何缓冲与贴图；5,184 三角面；1K 贴图转 512 WebP；展品 08 六屉洗手柜柜体（低画质回退为程序化洗手台；面盆、水壶、瓶与毛巾为附加道具） |
| Jug 01 | `public/assets/models/polyhaven/jug_01/` | Kuutti Siitonen／Poly Haven | CC0 | https://polyhaven.com/a/jug_01 | 完整 glTF、几何缓冲与贴图；5,770 三角面；1K 贴图转 512 WebP；展品 08 洗手台上的白瓷花卉水壶（低画质回退为程序化陶壶） |
| Rough Linen | `src/assets/textures/linen-*.webp` | colormass（摄影）、Rico Cilliers（处理）／Poly Haven | CC0 | https://polyhaven.com/a/rough_linen | OpenGL 法线、粗糙度；本地为 512×512 WebP（原始下载分辨率与日期未记录，未知）；展品 08 床单、枕套与叠放亚麻布 |
| Poly Wool Herringbone | `src/assets/textures/wool-*.webp` | colormass（摄影）、Rico Cilliers（处理）／Poly Haven | CC0 | https://polyhaven.com/a/poly_wool_herringbone | OpenGL 法线、粗糙度；本地为 512×512 WebP（原始下载分辨率与日期未记录，未知）；展品 08 病床羊毛毯 |
| Terry Cloth | `src/assets/textures/terry-*.webp` | colormass（摄影）、Rico Cilliers（处理）／Poly Haven | CC0 | https://polyhaven.com/a/terry_cloth | OpenGL 法线、粗糙度；本地为 512×512 WebP（原始下载分辨率与日期未记录，未知）；展品 08 洗手台垂挂毛巾 |
| Boeing B-17 Flying Fortress | `public/assets/models/b17/boeing-b-17-flying-fortress.glb` | airmuseums.co.uk（Marcus Greenwood／mgg8） | 用户确认的非商用渠道许可；仅限本项目非商业展示，不得转售、商用、再许可，也不得表述为 CC0 或无条件授权 | https://airmuseums.co.uk/hangar/boeing-b-17-flying-fortress | B-17G，涂装 42-31983 “Mary Alice”，IY-G，401st Bomb Group，1944；687,186 三角面，1.4 MB，含顶部／侧面／底部涂装与法线贴图；仅高／均衡画质加载，手机低画质继续使用简化教学模型；运行时按真实翼展自动缩放至展柜内 2.24 m |

3DAssets.dev 许可说明：https://3dassets.dev/license 。其 CC0 资产许可文本：https://creativecommons.org/publicdomain/zero/1.0/ 。

Poly Haven 许可说明：https://polyhaven.com/license 。CC0 文本：https://creativecommons.org/publicdomain/zero/1.0/ 。

上表 Poly Haven 与 3DAssets.dev 资产的本地快照下载日期均未记录，统一记为“未知”；三角面数、贴图尺寸与文件版本按本地归档统计，源站资产可能已更新，本地文件不声称与源站当前版本一致。

### B-17 模型使用限制

B-17G 模型仅按用户确认的非商用渠道用于本项目展示。该资产**不是 CC0**，不授予商业使用权，也不构成无条件授权；不得转售、再许可或用于商业产品。对外展示时应保留上述来源与限制说明。若需商业使用，必须另行取得权利人许可。

高／均衡画质的飞机展品使用用户提供的 airmuseums B-17G 模型（机型、涂装与来源见上表）；低画质保留按公开三视图校正比例的程序化教学模型，作为性能降级。两者均不声称是扫描文物或精确工程复原。三视图仅作为低画质模型的建模参考保存在 `public/assets/reference/b17g-3view.png`，不在运行时加载；其来源为 Wikimedia Commons 的 *Boeing B-17G Flying Fortress 3-view line drawing*，作者 Kaboldy，CC BY-SA 3.0，原始页面 https://commons.wikimedia.org/wiki/File:Boeing_B-17G_Flying_Fortress_3-view_line_drawing.svg 。展陈中的报纸、选票、铭牌为教学示意，不冒充历史原件；报纸封面使用项目内已署名的 1936 年竞选照片合成，并在画面下方标注“时代影像合成封面 · 非原版复制”。

### 展品 3–8 的模型与材质

展品 03《九项预知实验与统计显著》、04《乳腺筛查阳性之后》、05《100 项心理学研究的重复实验》、06《巧克力消费与诺贝尔奖》的实体陈设由两部分组成：展台、铭牌、灯箱、钟罩与图表纹理仍由项目代码在运行时生成；主体道具改用上表新增的 Poly Haven CC0 资产（学校椅、摇臂台灯、皮面档案夹、木碗）与两套 CC0 PBR 贴图（Velour Velvet 幕布、Wood Table Worn 木料）。四件模型均以下载原样的 1K glTF 直接加载，运行时只做缩放、旋转与摆放，未修改网格或重绘贴图；两套贴图仅由 1K 原图转码为 WebP，未改内容。作者、来源与许可见上表，许可说明见 https://polyhaven.com/license （CC0 1.0，无署名义务；本项目仍在此逐项署名）。

展品 07《1973 年伯克利研究生招生与汇总录取率》与 08《塞麦尔维斯与产褥热》沿同一做法：展台、铭牌、图表与历史图片仍由代码生成；主体家具改用上表的 Poly Haven CC0 模型（金属办公桌、旧钢制床架、彩绘木椅、旧木柜、陶水壶），并以 Velour Velvet、Wood Table Worn、Rough Linen、Poly Wool Herringbone、Terry Cloth 五套 CC0 PBR 贴图补足织物与木作质感。模型均以下载原样的 1K glTF 加载，运行时只做缩放、旋转与摆放，未修改网格或重绘贴图；贴图仅转码为 WebP。低画质与加载失败的回退方式见上表逐项说明。

图表、奖章、摘要卡、屏幕内容、乳腺影像示意与巧克力包装均为教学示意，按公开研究结论重绘，不冒充原始论文图表、真实奖章、临床病例或商品实物；相关画面已在展签或说明牌上标注“教学示意”。时间线新增的历史图片属于第三方摄影或插画，逐图授权记录见下文各案小节。

## 1936 年大选时间线

以下四张均为**时代背景**，不是《文学文摘》问卷、抽样名单、预测刊物页面或选举统计原件。

1. **The Roosevelt Caravan**，1936-08-21，FDR Presidential Library & Museum，CC BY 2.0。  
   本地：`src/assets/history/roosevelt-caravan-1936.jpg`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:The_Roosevelt_Caravan.jpg  
   机构发布页：https://www.flickr.com/photos/fdrlibrary/8100605020/  
   许可：https://creativecommons.org/licenses/by/2.0/

2. **Alf M. Landon visiting Los Angeles during his campaign**，1936 年，Los Angeles Daily News／UCLA Library Special Collections，CC BY 4.0。  
   本地：`src/assets/history/landon-los-angeles-1936.webp`。  
   Commons 资料页：https://commons.wikimedia.org/wiki/File:Alf_M._Landon_visiting_Los_Angeles_during_his_campaign.jpg  
   UCLA 馆藏条目：https://digital.library.ucla.edu/catalog/ark:/21198/zz00288c4c  
   许可：https://creativecommons.org/licenses/by/4.0/  
   许可核验：UCLA 馆藏条目的“Use This Item”区域明确标注 CC BY 4.0。本项目以该机构条目为许可依据，不以 Commons 的许可审核状态代替机构授权说明。

3. **Campaign rally at Madison Square Garden**，1936-10-31，FDR Presidential Library & Museum，CC BY 2.0。  
   本地：`src/assets/history/roosevelt-rally-1936.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:Campaign_rally_at_Madison_Square_Garden._FDR,_Gov._Lehman,_Sen._Wagner._October_31,_1936_(8100592017).jpg  
   许可：https://creativecommons.org/licenses/by/2.0/

4. **Eleanor Roosevelt votes at Hyde Park, New York**，1936-11-03，FDR Presidential Library & Museum，CC BY 2.0。  
   本地：`src/assets/history/eleanor-votes-1936.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:Eleanor_Roosevelt_votes_at_Hyde_Park,_New_York._November_3,_1936_(8100594509).jpg  
   许可：https://creativecommons.org/licenses/by/2.0/

## 返航飞机时间线

以下四张为**人物资料或时代背景**，不是 Wald 原始样本表或备忘录插图。飞机战损照片只是单个实例，不能用来推断弹孔分布。

1. **Abraham Wald**，拍摄日期未标注，Konrad Jacobs／Mathematisches Forschungsinstitut Oberwolfach，CC BY-SA 2.0 DE。  
   本地：`src/assets/history/abraham-wald.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:Abraham_Wald.jpg  
   许可：https://creativecommons.org/licenses/by-sa/2.0/de/

2. **Color Photographed B-17E in Flight**，约 1942 年，U.S. Air Force／National Museum of the U.S. Air Force，美国联邦政府作品，公有领域。  
   本地：`src/assets/history/b17e-flight-1942.jpg`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:Color_Photographed_B-17E_in_Flight.jpg  
   机构原图地址：http://www.nationalmuseum.af.mil/shared/media/photodb/photos/060515-F-1234S-018.jpg

3. **B-17 with damaged engine**，1942—1944 年，U.S. Air Force，美国联邦政府作品，公有领域。  
   本地：`src/assets/history/b17-damaged-engine-1942-44.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:B-17_with_damaged_engine.jpg

4. **Damaged tail of B-17**，1943-02-01，U.S. Air Force，美国联邦政府作品，公有领域。  
   本地：`src/assets/history/b17-damaged-tail-1943.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:Damaged_tail_of_B-17.jpg  
   内容核验：原始说明及图片元数据明确记载，B-17F-5-BO（序列号 41-24406，“All American III”）因碰撞导致尾部严重受损，左侧水平安定面完全脱落。这是碰撞个案，并非弹孔照片，不属于 Wald 的弹孔样本或原始数据，也不能用于推断弹孔分布。

美国联邦政府作品说明：https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/United_States#Works_of_the_US_federal_government 。

## 3 号案例《九项预知实验与统计显著》时间线

以下三张均为**人物资料**，用于辨认研究者，不是论文、实验材料或数据原件。图片拍摄时间与 2011 年论文发表时间并不一致，页面已逐张标注。

1. **Daryl Bem at the 1983 CSICOP Conference**，1983 年（会议描述；Commons 信息框 date 字段为 2013-02-18，与原页 1983 年描述冲突），Robert Sheaffer，CC BY-SA 3.0。  
   本地：`src/assets/history/bem-1983-csicop.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:DarylBem.jpg  
   许可：https://creativecommons.org/licenses/by-sa/3.0/  
   核验说明：Commons 说明只写「At the 1983 CSICOP Conference in Buffalo, NY」，未逐字注明画面中发言者姓名；本项目依据文件名、分类与说明用于辨认 Bem，并在 caption 中保留这一不确定性。  
   日期与修改：Commons 信息框 date 字段为 2013-02-18，与原页 1983 年会议描述冲突；该字段含义原页未说明，上传日志显示 2013-02-18 有首次上传记录（RobertoTenore），但页面未明确该字段即上传日期，故不作断言；描述与分类指向 1983 年 CSICOP 会议，具体拍摄日期仍不确定。2019-06-19 Sebastian Wallroth 用 CropTool 裁去 2% 水平、1% 垂直并移除边框；本项目仅转 WebP 与等比缩放。  
   署名要求：标明作者 Robert Sheaffer、许可 CC BY-SA 3.0 并附许可链接；如作出改编，须以相同许可分享。本项目仅作格式转换与等比缩放。

2. **Eric-Jan Wagenmakers**，2024-10-18，RJRyder，CC BY-SA 4.0。  
   本地：`src/assets/history/wagenmakers-2024.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:EJ_Wagenmakers_2.jpg  
   许可：https://creativecommons.org/licenses/by-sa/4.0/  
   核验说明：拍摄于阿姆斯特丹「Bayesian Methods for the Social Sciences」会议；Wagenmakers 是 2011 年方法学批评作者之一，但照片远晚于论文。  
   署名要求：标明作者 RJRyder、许可 CC BY-SA 4.0 并附许可链接；如作出改编，须以相同许可分享。本项目仅作格式转换与等比缩放。

3. **Richard Wiseman at TAM London 2009**，2009-10-03，Gaius Cornelius，CC BY-SA 3.0。  
   本地：`src/assets/history/wiseman-2009.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:Richard_Wiseman_TAM_London_2009.jpg  
   许可：https://creativecommons.org/licenses/by-sa/3.0/  
   核验说明：Wiseman 参与 2012 年针对 Bem 实验 9 的三次预注册重复；该照片为公开活动演讲照，不是重复实验材料。Commons 文件页同时标注 CC BY-SA 3.0 与 GFDL 双许可，本项目按 CC BY-SA 3.0 使用。  
   署名要求：标明作者 Gaius Cornelius、许可 CC BY-SA 3.0 并附许可链接；如作出改编，须以相同许可分享。本项目仅作格式转换与等比缩放。

## 4 号案例《乳腺筛查阳性之后》时间线

以下三张为**人物资料、技术示意与临床影像资料**，不是论文图表、具体病例记录或案例原始证据。临床照片含乳腺影像，页面已注明其性质。

1. **Gerd Gigerenzer**，2014-05-16，Franz Johann Morgenbesser，CC BY-SA 2.0。  
   本地：`src/assets/history/gigerenzer-2014.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:Gerd_Gigerenzer-7212_(14010720919).jpg  
   许可：https://creativecommons.org/licenses/by-sa/2.0/  
   核验说明：拍摄于 Coface Country Risk Conference；Gigerenzer 是 2007 年健康统计沟通研究的第一作者。Commons 文件页为 Flickr 原图，Flickrreview 于 2015-11-17 通过 CC BY-SA 2.0 审核。  
   署名要求：标明作者 Franz Johann Morgenbesser、许可 CC BY-SA 2.0 并附许可链接；如作出改编，须以相同许可分享。本项目仅作格式转换与等比缩放。

2. **Mammography in process（NCI 医学插画）**，2007-09-20，Alan Hoofring／National Cancer Institute，美国联邦政府作品，公有领域。  
   本地：`src/assets/history/mammography-nci-drawing.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:MammographyinprocessGraphic.jpg  
   机构条目：https://visualsonline.cancer.gov/details.cfm?imageid=4361（NCI Visuals Online ID 4361）  
   许可：https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/United_States#Works_of_the_US_federal_government  
   核验说明：这是医学插画，不是临床照片或病例记录，也不是论文图表。  
   署名要求：美国联邦政府作品不强制署名；本项目保留作者 Alan Hoofring、机构 NCI 与来源链接，以便核查。

3. **Mammogram（NCI 临床照片）**，原始页面未标注拍摄日期，National Cancer Institute，美国联邦政府作品，公有领域。  
   本地：`src/assets/history/mammogram-nci.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:Mammogram.jpg  
   机构原图：http://www.cancer.gov/images/cdr/live/CDR415525-750.jpg  
   许可：https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/United_States#Works_of_the_US_federal_government  
   核验说明：NCI 公开的临床教育照片，画面含乳腺临床影像；不是本案例某位患者的影像，也不是统计图表。原始页面未标注拍摄日期，页面已如实注明。  
   署名要求：美国联邦政府作品不强制署名；本项目保留机构 NCI 与来源链接，以便核查。

## 5 号案例《100 项心理学研究的重复实验》时间线

以下两张为**人物资料**，不是 2015 年重复实验的数据、团队合影或现场记录。

1. **Brian Nosek（2020 年 COS 官方视频截帧）**，2020-04-15，Center for Open Science，CC BY 3.0。  
   本地：`src/assets/history/nosek-cos-2020.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:Brian_Nosek_for_Center_for_Open_Science.jpg  
   视频来源：https://www.youtube.com/watch?v=gn8yxxyIwBU  
   许可：https://creativecommons.org/licenses/by/3.0/  
   核验说明：Commons 文件页记录该图取自 Center for Open Science 官方 YouTube 视频，Commons 的 YouTubeReview 于 2024-04-27 核验视频为 CC BY 3.0；YouTube oEmbed 显示视频标题为「A message from Center for Open Science Director Brian Nosek.」、频道为 Center for Open Science；截帧位于 2:16，经裁剪与提亮。Nosek 是 COS 联合创始人，该机构协调了 2015 年 Open Science Collaboration 的重复实验。  
   署名要求：标明作者 Center for Open Science、许可 CC BY 3.0 并附许可链接；如作出改编，须注明修改。本项目仅转 WebP 与等比缩放。  
   替换说明：原使用的 `Brian Nosek Headshot 2022.jpg` 虽在 Commons 页面标为 CC0，但原文件 EXIF 记录 Artist 为 JEN FARIELLO、Copyright 为 JENFARIELLO PHOTOGRAPHY，与页面作者 Brian Nosek 及来源「Sent to me」冲突，无法确认 CC0 授权，已从数据与运行时移除，改用上述视频截帧。

2. **John Ioannidis at an OSCE Parliamentary Assembly web dialogue**，2021-05-26（活动为 2021-05-25），OSCE Parliamentary Assembly，CC BY-SA 2.0。  
   本地：`src/assets/history/ioannidis-2021.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:John_Ioannidis_speaks_at_Parliamentary_Web_Dialogue_Environmental_Security_Public_Health_Nexus_25_May_2021.png  
   许可：https://creativecommons.org/licenses/by-sa/2.0/  
   核验说明：该文件是线上会议视频截图，画质受源视频限制；Commons 文件页标注为 OSCE Parliamentary Assembly 的 Flickr 原图，Flickrreview 于 2022-01-26 通过 CC BY-SA 2.0 审核。Ioannidis 2005 年的论文是本案例引用的方法学背景，照片本身不是 2015 年研究材料。  
   署名要求：标明作者机构 OSCE Parliamentary Assembly、许可 CC BY-SA 2.0 并附许可链接；如作出改编，须以相同许可分享。本项目仅作格式转换与等比缩放。

## 6 号案例《巧克力消费与诺贝尔奖》时间线

以下两张为**主题示意与时代背景**，不是 Messerli 论文使用的数据图表，也不表示个人层面的因果或个人关联。

1. **Chocolate**，2005-02-13，André Karwath (Aka)，CC BY-SA 2.5。  
   本地：`src/assets/history/chocolate-2005.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:Chocolate.jpg  
   许可：https://creativecommons.org/licenses/by-sa/2.5/  
   核验说明：画面为 Alpia 品牌巧克力堆，仅作研究主题示意，不是各国人均消费数据或论文统计结果。  
   署名要求：标明作者 André Karwath (Aka)、许可 CC BY-SA 2.5 并附许可链接；如作出改编，须以相同许可分享。本项目仅作格式转换与等比缩放。

2. **Nobel Prize winners 2012**，2012-12-07，Bengt Nyman，CC BY 2.0。  
   本地：`src/assets/history/nobel-laureates-2012.webp`。  
   原始资料页：https://commons.wikimedia.org/wiki/File:Nobel_Prize_winners_2012.jpg  
   许可：https://creativecommons.org/licenses/by/2.0/  
   核验说明：Commons 描述称照片拍摄于「颁奖典礼期间」，但文件日期为 2012-12-07 14:17，而诺贝尔奖颁奖典礼通常在 12 月 10 日举行；本图按「诺奖周公开活动」标注，具体场次未核实，不称颁奖典礼。画面含 Alvin E. Roth、Brian Kobilka、Robert J. Lefkowitz、David J. Wineland、Serge Haroche。  
   署名要求：标明作者 Bengt Nyman、许可 CC BY 2.0 并附许可链接。本项目仅作格式转换与等比缩放。

## 7 号案例《1973 年伯克利研究生招生与汇总录取率》时间线

以下三张为**校园场景、奠基仪式与藏书票**，均只作时代背景，不是 1975 年 Science 论文的数据表、招生档案或院系记录。案例页的申请、录取与分系数字来自 Bickel、Hammel、O’Connell 1975 年原文及 Berkeley Math Circle 教学讲义，图片本身不承载这些数字。

1. **Live oaks, faculty glade at University of California (Berkeley College), ca. 1900**，约 1900 年，Detroit Publishing Co.，公有领域。  
   本地：`src/assets/history/berkeley-oaks-1900.jpg`。  
   Commons 资料页：https://commons.wikimedia.org/wiki/File:Live_oaks,_faculty_glade_at_University_of_California_(Berkeley_College),_ca._1900.jpg  
   机构原始记录：https://hdl.loc.gov/loc.pnp/ppmsca.17911 （Library of Congress, Prints and Photographs Division）  
   许可：https://creativecommons.org/publicdomain/mark/1.0/  
   核验说明：Commons 文件页与国会图书馆记录均标注 Public domain；作者 Detroit Publishing Co.，约 1900 年，数字编号 ppmsca.17911。本地文件仅等比缩放并重新编码为 JPG，未裁切。仅用于呈现案例所在的校园历史环境。

2. **Phoebe Hearst breaking ground for University House, University of California, Berkeley, 1900**（Commons 原文件名为 *Phoebe Hearst and University of California Berkeley groundbreaking ceremony 1900*），1900 年，S. F. Call（摄影），公有领域。  
   本地：`src/assets/history/berkeley-groundbreaking-1900.jpg`。  
   Commons 资料页：https://commons.wikimedia.org/wiki/File:Phoebe_Hearst_and_University_of_California_Berkeley_groundbreaking_ceremony_1900.jpg  
   许可：https://creativecommons.org/publicdomain/mark/1.0/  
   核验说明：Commons 文件页标注 Public domain；Credit 记作 The Wave, May 19, 1900，照片署名 Courtesy S. F. Call；Commons 描述与分类明确画面是 1900 年 5 月 12 日 Phoebe Hearst 为 **University House（校长官邸）奠基**，不是整个伯克利分校的建校奠基。本期封面即该照片的杂志呈现。本地文件仅等比缩放并重新编码为 JPG，未裁切。仅用于定位校园与时代，不是 1973 年招生数据。

3. **伯克利图书馆藏书票（1903）**，1903 年，A. R. Whelan，公有领域。  
   本地：`src/assets/history/berkeley-library-1903.jpg`。  
   Commons 资料页：https://commons.wikimedia.org/wiki/File:University_of_California,_Berkeley_Library_-_DPLA_-_4939e5e7f8a2e0bea871eaeba1c0ae6e.jpg  
   机构原始记录：https://digital.library.illinois.edu/items/4bc6ee70-3fcc-0134-1da0-0050569601ca-3 （University of Illinois Urbana-Champaign Library，John Starr Stewart Ex Libris Collection）  
   许可：https://creativecommons.org/publicdomain/mark/1.0/ ；机构记录 Rights 为 No Copyright - United States，https://rightsstatements.org/page/NoC-US/1.0/ 。  
   核验说明：Commons 文件页标注 Public domain；机构原始记录明确标注 Style=Book plate、Bookplate Type=Pictorial、Bookplate Function=Ownership、Designer=Whelan, A. R.、Date=1903。馆藏描述为黑色墨线印于米色纸，画面是缆车、高架轨道与两侧露根树木，藏书票文字为 “UNIVERSITY OF CALIFORNIA / ANDREW SMITH HALLIDIE: REGENT 1868–1901”；Hallidie 为缆车发明者，1868–1901 年任校董。此图是藏书票图案，不是图书馆建筑或校园照片，仅作历史背景。

## 8 号案例《1847 年维也纳产科诊室与手部清洁》时间线

以下三张为**人物、建筑与原始文献影像**，不是两间诊室的死亡率表格或医院病历原件；成图时间均早于 1847 年或为事后出版物，不得据此证明诊室死亡率的差异。

1. **Borsos & Doctor Semmelweis Ignác**，1860 年，Borsos & Doctor 摄影工作室（József Borsos、Albert Doctor），布达佩斯，公有领域。  
   本地：`src/assets/history/semmelweis-portrait-1860.jpg`。  
   Commons 资料页：https://commons.wikimedia.org/wiki/File:Borsos_%26_Doctor_Semmelweis_Ign%C3%A1c.jpg  
   许可：https://creativecommons.org/publicdomain/mark/1.0/  
   核验说明：Commons 文件页标注 Public domain，作者字段并列 József Borsos、Albert Doctor，未区分为绘画或摄影等分工；说明为本 1860 年由布达佩斯 “Borsos és Doctor” 工作室拍摄的照片，来源 Ágnes Szemerédi 2022 年 OSZK 博客（https://nemzetikonyvtar.blog.hu/2022/04/26/borsos_jozsef_es_doctor_albert_fenykepeszeti_egyuttmukodese_a_19_szazadban_a_fenykepeszet_uttoroi_22 ）。后来的 Jenő Doby 铜版画即以此照片为原型。本地文件即该照片，仅等比缩放并重新编码为 JPG，未裁切。仅用于辨认案例人物。

2. **Ansicht des Narrenthurms, dan des Universal- und Militaire-Spitals, von der Rückseite**，18 世纪末（确切年份待核：奥地利国家图书馆记录作 1781 年，Commons 文件页作 1787 年），Joseph Schaffer（绘／刻，奥地利国家图书馆记录另列 Peter Schaffer），公有领域。  
   本地：`src/assets/history/vienna-general-hospital-1787.jpg`。  
   Commons 资料页：https://commons.wikimedia.org/wiki/File:%22Ansicht_des_Narrenthurms,_dan_des_Universal-_und_Militaire-Spitals,_von_der_R%C3%BCckseite%22_(Jos._Schaffer,_1787).jpg  
   机构原始记录：https://onb.digital/result/10B93F72 （Österreichische Nationalbibliothek；题名 “Allgemeines Krankenhaus mit Narrenturm”，标注 1781 年，记 “Nach der Natur gezeichnet und gestochen von Josef und Peter Schaffer. Foto nach Stich.”）  
   许可：https://creativecommons.org/publicdomain/mark/1.0/  
   核验说明：Commons 文件页标注 Public domain（作者 Joseph Schaffer，1757–1825，成图逾 70 年），并注明来源即奥地利国家图书馆数字记录 10B93F72；Commons 文件 801×593，与本地文件完全一致（91,071 字节），可确认二者为同一幅版画的翻拍照片。ONB 记录类别为 Bild / Fotografie，标题 “Allgemeines Krankenhaus mit Narrenturm”，描述 “Ansicht von Norden mit Staffage. Nach der Natur gezeichnet und gestochen von Josef und Peter Schaffer. Foto nach Stich.”，年代标注 1781 年；Commons 上传者将文件题名并标注为 1787 年，称塔楼为 1784 年原建状态。Narrenturm 于 1784 年启用（维也纳自然史博物馆、维也纳大学校园资料），1781 年说与画面中已建成的塔楼不相容，确切成图年份待核。版画原件与翻拍照片均属公有领域；本地文件未作修改。仅呈现医院建筑的历史外观，不用于证明两家产科诊室的死亡率差异。

3. **Semmelweis, Die Aetiologie..., 1861; title page (Wellcome L0014477)**，1861 年，Wellcome Collection（Wellcome Images），**CC BY 4.0**。  
   本地：`src/assets/history/semmelweis-etiology-1861.jpg`。  
   Commons 资料页：https://commons.wikimedia.org/wiki/File:Semmelweis_%22Die_aetiologie...%22,_1861;_title_page_Wellcome_L0014477.jpg  
   机构原始记录：Wellcome Images L0014477，Credit 记作 https://wellcomeimages.org/indexplus/image/L0014477.html （Wellcome Collection，伦敦）  
   许可：CC BY 4.0，https://creativecommons.org/licenses/by/4.0 。Commons 文件页的 LicenseShortName 为 “CC BY 4.0”、UsageTerms 为 “Creative Commons Attribution 4.0”、AttributionRequired 为 true；本图**不是** Public domain。  
   署名要求：使用时应署名 **Wellcome Collection** 并附上述许可链接；如作出改编，须注明修改。本项目未作改编，仅将 Wellcome 数字影像等比缩放至宽 1100 px 并重新编码为 JPG，未裁切、无其他修改。  
   核验说明：作品为 Ignaz Philipp Semmelweis 1861 年著作《Die Aetiologie...》的扉页，Wellcome Collection 藏品编号 L0014477。此图仅为扉页影像，正文表格与数字以案例来源区所列论文和综述的转述为准。

### 展品 7–8 的 3D 场景与教学重构说明

展品 7、8 的展柜、雕花下部、灯箱、铭牌与玻璃罩沿用 1、2 号展品的同一套程序化构件与 CC0 材质（木料、大理石、玻璃、黄铜），仅整体等比缩放并按墙面朝向摆放；未替换用户的 B-17 GLB。柜内核心家具改用上表新增的 Poly Haven CC0 实物模型：展品 07 的金属办公桌（Ulan Cabanilla），展品 08 的铸铁病床架（Luca B）、梯背木椅（Kirill Sannikov）、六屉洗手柜（James Ray Cock）与白瓷花卉水壶（Kuutti Siitonen）；均为原样 1K glTF，运行时只做缩放、旋转与摆放，未修改网格，贴图仅转码为 512 WebP。床垫、床单、羊毛毯、枕头、叠放亚麻布与垂挂毛巾使用 Rough Linen、Poly Wool Herringbone、Terry Cloth 三套 CC0 PBR（仅法线、粗糙度，512 WebP）配合圆角几何与接触阴影。扶手椅、学校椅、摇臂台灯与皮面档案夹继续使用上表已有的 Poly Haven CC0 资产（ArmChair_01、SchoolChair_01、desk_lamp_arm_01、binder_notebook）。其余道具——图表立板、陶瓷面盆、药瓶、皂碟、桌面申请表、姓名牌与床品织物——仍为项目代码在运行时生成的**教学示意道具**，不是历史文物、原始档案、真实医疗器械或可引用的历史图像。历史画框的纹理方向已按 glTF 的 V 轴约定修正（关闭 TextureLoader 默认的 flipY 翻转）；展品 07 的两张统计图与历史照片小画架分层摆放、互不遮挡，柜内展板、照片与病床高度均低于后方画框主体，不遮挡柜后历史照片与前方铭牌。低画质（手机）继续使用程序化简化件，不请求上述新模型。

两案的步骤、对话式论证与「关键错误」均为**教学重构**，案例数据中已逐步标注 `【模拟论证】`，不冒充真实历史对话、当事人决策或原始记录。招生统计以 Bickel、Hammel、O’Connell 1975 年 *Science* 论文（及 UCMerced 全文 PDF）、UCBAdmissions 的 R 数据集说明与 Berkeley Math Circle 讲义为准；塞麦尔维斯的死亡率数字以 Semmelweis 1861 年著作英译（academia.dk 医学史文库）Table 2（德文原版 Table 6）为原始口径，并与 Noakes 等 2008 年 PMC 综述、WHO/NBK144018 概览交叉核对；消毒自 1847 年 5 月中旬开始，5 月为过渡月（36/294，12.24%），作者称为「剩余的七个月」的是 1847 年 6–12 月（1,841 例、56 死、3.04%），不能把 5 月并入而写成八个月。展品 7 必须按两个范围分别引用，且百分比的分母是各性别申请人数、不是申请总数：全校 12,763 份申请中男性 8,442 份（录取 3,738 人，44.3%）、女性 4,321 份（录取 1,494 人，34.6%）；UCBAdmissions 六系子集 4,526 份申请中男性 2,691 份（录取 1,198 人，44.5%）、女性 1,835 份（录取 557 人，30.4%）。12,763 与 4,526 分别是两个范围的总申请数，不是任何百分比的分母。柜台上的汇总两柱与六对分系柱均只使用六系子集，不与全校总体混用；逐系数字的分母为该系男女各自的申请人数。未找到许可明确且可核验的招生材料原件或诊室现场影像，故不接入此类图片，也不以背景图替代原始证据。

### 3–6 号案例未采用的候选资料

- **Brian Nosek Headshot 2022**：Commons 页面标 CC0，但原文件 EXIF 的 Artist 为 JEN FARIELLO、Copyright 为 JENFARIELLO PHOTOGRAPHY，与页面作者 Brian Nosek 及来源「Sent to me」冲突；未能取得摄影师或权利人的可信授权证明，已从数据与运行时移除，改用 Center for Open Science 官方视频截帧。
- **NCI「Mammograms, not just once but for a lifetime」展览照片**：Commons 页面与许可（公有领域）可核验，但下载多次返回 429 限流错误页，未能取得原始文件并完成视觉核验，因此不接入。
- **1958 年诺贝尔晚宴照片**：Commons 页面、作者与公有领域状态可核验，但同样因 429 限流未能下载并完成视觉核验，因此不接入。
- **Franz Messerli 肖像**：未找到许可明确的自由授权照片，6 号案例不设研究者肖像。
- **2015 年 Open Science Collaboration 发布现场照片**：未找到许可明确且可核验的自由授权照片，5 号案例不设事件现场图。

上述未采用项不得以其他图片冒充，也不得以背景图替代原始证据。

## 史实与示意边界

两案的学术史实来源继续保存在 `src/data/cases.json`，包括 Wald 备忘录 CNA 重印本与 Mangel、Samaniego 的论文，以及 1936 年民调研究。教学步骤、报纸、选票与弹孔分布均明确标为模拟或教学设定。史实案例的来源另含 Bickel、Hammel、O’Connell 1975 年 *Science* 论文与 Berkeley Math Circle 讲义（展品 7），以及 Semmelweis 1861 年著作英译 Table 2、Noakes 等 2008 年 PMC 综述与 WHO/NBK144018 概览（展品 8）；展品 8 的 5 月过渡月与 6–12 月七个月统计口径已在案例页注明。历史图片的逐张元数据、阶段、署名、许可和原始页面另存于 `src/data/images.json`，并在案件时间线及灯箱中展示。
