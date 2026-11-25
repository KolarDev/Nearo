import { StyleSheet, Text, View } from 'react-native';
export default function Home() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nearo</Text>
      <Text style={styles.greeting}>Hello World!</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
  },
  title: { fontSize: 36, fontWeight: '600', color: '#0f172a' },
  greeting: { marginTop: 12, fontSize: 20, color: '#0f172a' },
});
