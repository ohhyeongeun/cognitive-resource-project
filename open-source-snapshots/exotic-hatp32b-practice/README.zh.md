[한국어](README.md) | [English](README.en.md) | [简体中文](README.zh.md)

# EXOTIC 练习分析：HAT-P-32 b 凌星光变曲线

使用 NASA Exoplanet Watch 的官方分析程序 EXOTIC 4.3.1 分析公开练习数据（HAT-P-32 b、MicroObservatory 6 英寸望远镜、2017-12-20 UT、142 张 FITS 图像）的记录。练习数据可从 [rzellem/EXOTIC_sampledata](https://github.com/rzellem/EXOTIC_sampledata) 下载，未包含在本仓库中。

## 结果摘要
| 数值 | 本次分析 | 比较基准 |
|---|---|---|
| 凌星中心时刻 Tmid (BJD_TDB) | 2458107.71028 ± 0.00095 | 根据公开轨道周期预测的值 2458107.71129 ± 0.00014 |
| 与预测的差异 (O−C) | −1.5 ± 1.4 分钟 | 在误差范围内一致 |
| 半径比 Rp/R* | 0.1591 ± 0.0039 | 先验值 0.1489 ± 0.0006（大约大 2.5σ） |
| 凌星深度 | 2.53 ± 0.13 % | |
| 轨道倾角 | 89.59 ± 0.85° | |
| 凌星持续时间 | 0.1316 ± 0.0006 天（约 3.2 小时） | |
| 残差散布 | 0.57 % | EXOTIC 文档示例为 0.54 % |


### 解读
- 凌星时刻与根据公开轨道周期得出的预测在 1σ 内相符。这确认了分析过程运行正常。
- 半径比略大于先验值，很可能是因为 EXOTIC 未使用比较星（"Best Comparison Star: None"），仅用大气质量校正进行拟合。
- EXOTIC 文档中的示例输出（旧版本，使用比较星 #2）为 Tmid 2458107.714007 ± 0.000856、Rp/R* 0.1503 ± 0.0009。

## 为离线环境所做的更改
由于分析环境无法连接部分外部服务器，在 `setup/run_exotic_offline.py` 中更改了三处。在可上网的普通 PC 上不需要这些更改。
1. IERS 地球自转数据：使用随 astropy 一同安装的文件。
2. 太阳系质心时刻转换：使用 astropy 内置星历代替 JPL DE430（差异小于 1 秒）。
3. 临边昏暗系数：直接使用 EXOTIC 官方文档示例输出中的 V 波段值（LD0 1.878、LD1 −3.315、LD2 3.916、LD3 −1.479）。

`setup/inits.json` 设置：关闭天体照片位置求解（plate solution）（若开启，一张图像会被公开上传到 nova.astrometry.net）、关闭 AAVSO 比较星自动添加、观测者代码留空。观测日期栏仍保留 EXOTIC 示例设置中的 “17-December-2017”，因此输出文件名附有该日期，但计算使用的是 FITS 头中的时刻，对结果没有影响。

## 复现
```bash
pip install exotic==4.3.1
git clone https://github.com/rzellem/EXOTIC_sampledata sampledata   # 包含 HatP32Dec202017 文件夹
cd setup
python -I run_exotic_offline.py -red inits.json -ov
```
请将 `inits.json` 中的 FITS 文件夹（`../sampledata/HatP32Dec202017`）和保存文件夹（`./out`）改为适合你自己环境的路径。

## 此结果不用于提交

这是使用公开的 HAT-P-32 b 示例进行的复现练习，不是新的观测结果或 AAVSO 投稿。公开快照包含 `setup/inits.json`、`setup/run_exotic_offline.py` 和 `results/final_params.json`，不再分发观测数据、视野图或光变曲线、运行日志和 AAVSO 格式输出。

## 许可证

原创脚本和文档采用 MIT 许可。配置改编自 EXOTIC 4.3.1 示例，并在 `THIRD-PARTY-EXOTIC-LICENSE.txt` 保留上游著作权声明。MIT 许可证不覆盖观测数据。
