import { useEffect, useState } from 'react';
import { FlatList, useWindowDimensions } from 'react-native';

import { PostTile } from '@/components/post-card';
import { Empty, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { useTheme } from '@/lib/theme';
import type { Post } from '@/lib/types';

export default function Saved() {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const [posts, setPosts] = useState<Post[] | null>(null);

  useEffect(() => {
    api.saved().then((r) => setPosts(r.posts)).catch(() => setPosts([]));
  }, []);

  if (!posts) return <Loading />;
  return (
    <FlatList
      style={{ backgroundColor: t.bg }}
      data={posts}
      numColumns={3}
      keyExtractor={(p) => String(p.id)}
      columnWrapperStyle={{ gap: 1 }}
      contentContainerStyle={{ gap: 1 }}
      renderItem={({ item }) => <PostTile post={item} size={(width - 2) / 3} />}
      ListEmptyComponent={<Empty icon="bookmark-outline" title="Save stories for later" body="Tap the bookmark on any story to keep its warning signs handy." />}
    />
  );
}
