// App.js
import React, { useState, useEffect } from 'react';
import { View, Text, useWindowDimensions, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import MainViewer from './components/MainViewer';
import { fetchGermanImages } from './modules/dataFetcher';

export default function App() {
  const [imageFiles, setImageFiles] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusText, setStatusText] = useState('正在读取沙盒缓存 / 同步共享图卡...');

  const [isFullScreen, setIsFullScreen] = useState(false);
  const [lastTap, setLastTap] = useState(0);

  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  useEffect(() => {
    async function loadData() {
      console.log(`[App.js] ======= 🔄 初始化：沙盒优先 + 增量同步共享文件夹 =======`);
      setStatusText('正在读取沙盒缓存 / 同步共享图卡...');

      const data = await fetchGermanImages();

      setImageFiles(data);
      if (data.length > 0) {
        setSelectedImage(data[0]);
      }
      setLoading(false);
    }

    loadData();
  }, []);

  const handleImageTap = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    if (now - lastTap < DOUBLE_TAP_DELAY) {
      setIsFullScreen(!isFullScreen);
    }
    setLastTap(now);
  };

  const handleSelectImage = (item) => {
    console.log(`[App.js] 🔄 切换选中卡片: 【${item.name}】`);
    setSelectedImage(item);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffffff' }}>
        <StatusBar style="auto" />
        <ActivityIndicator size="large" color="#22c55e" />
        <Text style={{ marginTop: 10, color: '#666', paddingHorizontal: 24, textAlign: 'center' }}>
          {statusText}
        </Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="auto" />
      <MainViewer
        imageFiles={imageFiles}
        selectedImage={selectedImage}
        setSelectedImage={handleSelectImage}
        isFullScreen={isFullScreen}
        handleImageTap={handleImageTap}
        windowWidth={windowWidth}
        windowHeight={windowHeight}
      />
    </>
  );
}
