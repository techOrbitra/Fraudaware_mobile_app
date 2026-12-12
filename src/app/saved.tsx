import { useEffect, useState } from 'react';
import { FlatList } from 'react-native';

import { PostRow } from '@/components/post-card';
import { Empty, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { useTheme } from '@/lib/theme';
import type { Post } from '@/lib/types';

export default function Saved() {
  const t = useTheme();
  const [posts, setPosts] = useState<Post[] | null>(null);

  useEffect(() => {
    api.saved().then((r) => setPosts(r.posts)).catch(() => setPosts([]));
  }, []);

  if (!posts) return <Loading />;
  return (
    <FlatList
      style={{ backgroundColor: t.bg }}
      data={posts}
      keyExtractor={(p) => String(p.id)}
      contentContainerStyle={{ paddingTop: 8, paddingBottom: 40 }}
      renderItem={({ item }) => <PostRow post={item} />}
      ListEmptyComponent={<Empty icon="bookmark-outline" title="Nothing saved yet" body="Tap the bookmark on any story to keep its warning signs handy." />}
    />
  );
}
