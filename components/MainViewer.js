// components/MainViewer.js
import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';

export default function MainViewer({
  imageFiles,
  selectedImage,
  setSelectedImage,
  isFullScreen,
  handleImageTap,
  windowWidth,
  windowHeight,
}) {
  return (
    <View style={styles.container}>
      {/* 👈 左侧区域：上下分层（图片大图区 + 词源备注区） */}
      <View style={styles.imageArea}>
        {/* 🖼️ 上半部分：大图显示区 */}
        <TouchableOpacity
          style={styles.imageWrapper}
          activeOpacity={1}
          onPress={handleImageTap}
        >
          {selectedImage?.uri ? (
            <Image
              source={typeof selectedImage.uri === 'number' ? selectedImage.uri : { uri: selectedImage.uri }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.noImagePlaceholder}>
              <Text style={styles.placeholderText}>
                请通过「文件」App 向 GermanCards_Images 放入图片
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {/* 📜 下半部分：词源备注区 */}
        <ScrollView style={styles.commentsContainer}>
          {selectedImage ? (
            <View>
              <Text style={styles.wordTitle}>
                {selectedImage.name.replace(/\.[^/.]+$/, '')}
              </Text>
              <View style={{ height: 16 }} />
              <Text style={styles.commentsContent}>
                {selectedImage.comments}
              </Text>
            </View>
          ) : (
            <Text style={styles.commentsContent}>暂无该单词的属性备注。</Text>
          )}
        </ScrollView>
      </View>

      {/* 👉 右侧区域：词库侧边栏 */}
      <View style={styles.sidebarContainer}>
        <Text style={styles.sidebarHeaderTitle}>词库列表</Text>
        <ScrollView contentContainerStyle={styles.sidebarScrollContainer}>
          {imageFiles.map((item) => {
            const isSelected = selectedImage?.name === item.name;
            const pureName = item.name.replace(/\.[^/.]+$/, '');

            return (
              <TouchableOpacity
                key={item.name}
                style={[styles.sidebarCard, isSelected && styles.sidebarActiveCard]}
                onPress={() => setSelectedImage(item)}
              >
                <Image
                  source={typeof item.uri === 'number' ? item.uri : { uri: item.uri }}
                  style={styles.sidebarThumbnail}
                  resizeMode="cover"
                />
                <Text
                  style={[styles.sidebarWordText, isSelected && styles.sidebarActiveWordText]}
                  numberOfLines={1}
                >
                  {pureName}
                </Text>
              </TouchableOpacity>
            );
          })}
          {imageFiles.length === 0 && (
            <Text style={styles.sidebarEmptyText}>暂无图卡</Text>
          )}
        </ScrollView>
      </View>

      {/* 🎯 全屏绝对定位蒙版层 */}
      {isFullScreen && selectedImage?.uri && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: windowWidth,
            height: windowHeight,
            backgroundColor: '#000000',
            zIndex: 9999,
          }}
        >
          <ScrollView
            maximumZoomScale={5}
            minimumZoomScale={1}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              width: windowWidth,
              height: windowHeight,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={handleImageTap}
              style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}
            >
              <Image
                source={typeof selectedImage.uri === 'number' ? selectedImage.uri : { uri: selectedImage.uri }}
                style={{ width: windowWidth, height: windowHeight }}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </ScrollView>

          <View style={[styles.exitTip, { pointerEvents: 'none' }]}>
            <Text style={styles.exitTipText}>双指放大 · 双击退出</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#fff',
  },
  imageArea: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: '#ffffff',
  },
  imageWrapper: {
    flex: 3,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  noImagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  commentsContainer: {
    flex: 1,
    backgroundColor: '#fafafa',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    padding: 12,
  },
  placeholderText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  wordTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007aff',
  },
  commentsContent: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  sidebarContainer: {
    width: 120,
    backgroundColor: '#ffffff',
    height: '100%',
    borderLeftWidth: 1,
    borderLeftColor: '#e0e0e0',
  },
  exitTip: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  exitTipText: {
    color: '#fff',
    fontSize: 12,
  },
  sidebarHeaderTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
    padding: 12,
    textAlign: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sidebarScrollContainer: {
    padding: 8,
    alignItems: 'center',
  },
  sidebarCard: {
    width: 100,
    padding: 6,
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  sidebarActiveCard: {
    borderColor: '#22c55e',
    backgroundColor: '#f0fdf4',
  },
  sidebarThumbnail: {
    width: 84,
    height: 60,
    borderRadius: 4,
    backgroundColor: '#f1f5f9',
    marginBottom: 4,
  },
  sidebarWordText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#334155',
    width: '100%',
    textAlign: 'center',
  },
  sidebarActiveWordText: {
    color: '#16a34a',
    fontWeight: 'bold',
  },
  sidebarEmptyText: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 20,
    textAlign: 'center',
  },
});
