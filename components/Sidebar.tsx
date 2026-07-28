// components/Sidebar.tsx
import React from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';

type SidebarImage = {
  name: string;
  uri: string;
};

type SidebarProps = {
  dynamicImages: SidebarImage[];
  selectedImage: SidebarImage | null;
  onSelectImage: (item: SidebarImage) => void;
};

export default function Sidebar({ dynamicImages, selectedImage, onSelectImage }: SidebarProps) {
  return (
    <View style={styles.sidebar}>
      <Text style={styles.headerTitle}>词库列表</Text>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {dynamicImages.map((item) => {
          const isSelected = selectedImage?.name === item.name;
          const pureName = item.name.replace(/\.[^/.]+$/, '');

          return (
            <TouchableOpacity
              key={item.name}
              style={[styles.card, isSelected && styles.activeCard]}
              onPress={() => onSelectImage(item)}
            >
              <Image source={{ uri: item.uri }} style={styles.thumbnail} resizeMode="cover" />
              <Text style={[styles.wordText, isSelected && styles.activeWordText]} numberOfLines={1}>
                {pureName}
              </Text>
            </TouchableOpacity>
          );
        })}
        {dynamicImages.length === 0 && <Text style={styles.emptyText}>暂无图卡</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 120,
    backgroundColor: '#ffffff',
    height: '100%',
    borderLeftWidth: 1,
    borderLeftColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
    padding: 12,
    textAlign: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  scrollContainer: {
    padding: 8,
    alignItems: 'center',
  },
  card: {
    width: 100,
    padding: 6,
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  activeCard: {
    borderColor: '#22c55e',
    backgroundColor: '#f0fdf4',
  },
  thumbnail: {
    width: 84,
    height: 60,
    borderRadius: 4,
    backgroundColor: '#f1f5f9',
    marginBottom: 4,
  },
  wordText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#334155',
    width: '100%',
    textAlign: 'center',
  },
  activeWordText: {
    color: '#16a34a',
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 20,
    textAlign: 'center',
  },
});
