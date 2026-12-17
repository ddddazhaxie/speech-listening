# 普通话双人语音听辨实验

[开始实验](https://ddddazhaxie.github.io/speech-listening/)

4 道成对比较、3 道练习和 18 道听辨与费力评分。答题记录以 CSV 文件下载到当前设备。网页支持本地打开 index.html。

## 录音来源

- 普通话矩阵句采用 [Hu、Warzybok、Scharf、Kollmeier、Chen 和 Hochmuth（2022）](https://doi.org/10.5281/zenodo.7063030) 的录音，遵循 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。录音经重采样、对齐、电平调整及双人混合。
- 矩阵句背景声采用 Wichern 等（2019）的 [WHAM!](https://wham.whisper.ai/)，由 Whisper 与 Mitsubishi Electric Research Laboratories 提供，遵循 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。取第一声道片段，去直流、淡入淡出并调整电平后混入语音，含背景声的材料用于非商业研究。
- 成对比较采用 [AISHELL-3](https://www.openslr.org/93/) 录音，遵循 [Apache 2.0](AISHELL-3-LICENSE.txt)。录音经重采样、对齐、调整电平和双人混合。
- 部分录音经语音分离处理。
