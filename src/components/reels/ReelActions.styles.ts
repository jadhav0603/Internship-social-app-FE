import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    elevation: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    padding: 16,
    paddingBottom: 72,
  },
  leftContainer: {
    flex: 1,
    marginRight: 60,
    minWidth: 0,
    transform: [{translateY: -16}],
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#fff',
    marginRight: 8,
  },
  authorName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    flexShrink: 1,
  },
  authorTextBlock: {
    flex: 1,
    marginRight: 12,
    minWidth: 0,
  },
  authorNamePressable: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  likedByText: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12,
    marginTop: 2,
  },
  followButton: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#fff',
  },
  followButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  caption: {
    color: '#fff',
    fontSize: 14,
    flexShrink: 1,
    minWidth: 0,
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    justifyContent: 'flex-start',
    minWidth: 0,
    width: '100%',
    maxWidth: '100%',
  },
  captionPressable: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  seeMoreInline: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
    flexShrink: 0,
  },
  rightContainer: {
    alignItems: 'center',
    gap: 20,
    marginBottom: 22,
  },
  actionButton: {
    alignItems: 'center',
  },
  actionText: {
    color: '#fff',
    fontSize: 12,
    marginTop: 0,
    fontWeight: '600',
  },
});
