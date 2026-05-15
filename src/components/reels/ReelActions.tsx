import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { styles } from './ReelActions.styles';

interface ReelActionsProps {
  likes: number;
  comments: number;
  isLiked: boolean;
  isBookmarked?: boolean;
  isFollowing: boolean;
  isFriend?: boolean;
  authorName: string;
  authorAvatar: string;
  caption: string;
  likedByText: string;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  onBookmark?: () => void;
  onAddFriend: () => void;
  onAuthorPress: () => void;
  onCaptionPress?: () => void;
  isOwnPost?: boolean;
  bottomInset?: number;
}

export const ReelActions: React.FC<ReelActionsProps> = ({
  likes,
  comments,
  isLiked,
  isBookmarked = false,
  isFollowing,
  isFriend = false,
  authorName,
  authorAvatar,
  caption,
  likedByText,
  onLike,
  onComment,
  onShare,
  onBookmark,
  onAddFriend,
  onAuthorPress,
  onCaptionPress,
  isOwnPost = false,
  bottomInset = 0,
}) => {
  // Hide button if already friends or if it's the user's own post.
  const showFriendButton = !isFriend && !isOwnPost;
  const isRequested = isFollowing;

  return (
    <View style={[styles.container, { paddingBottom: 16 + bottomInset }]}>
      <View style={styles.leftContainer}>
        <View style={styles.authorRow}>
          <Image source={{ uri: authorAvatar }} style={styles.avatar} />
          <View style={styles.authorTextBlock}>
            <TouchableOpacity activeOpacity={0.75} onPress={onAuthorPress}>
              <Text style={styles.authorName} numberOfLines={1} ellipsizeMode="tail">{authorName}</Text>
            </TouchableOpacity>
            <Text style={styles.likedByText}>{likedByText}</Text>
          </View>
          {showFriendButton && (
            <TouchableOpacity 
              onPress={isRequested ? undefined : onAddFriend} 
              style={[styles.followButton, isRequested && styles.requestedButton]}
              disabled={isRequested}
            >
              <Text style={styles.followButtonText}>
                {isRequested ? 'Requested' : 'Add Friend'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity activeOpacity={0.7} onPress={onCaptionPress}>
          <Text style={styles.caption} numberOfLines={2}>{caption}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.rightContainer}>
        <TouchableOpacity onPress={onLike} style={styles.actionButton}>
          <Svg width="32" height="32" viewBox="0 0 24 24" fill={isLiked ? "url(#likedGradient)" : "none"} stroke={isLiked ? "none" : "#ffffff"} strokeWidth={isLiked ? "0" : "2"}>
            <Defs>
              <LinearGradient id="likedGradient" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#ff2d55" />
                <Stop offset="100%" stopColor="#ff6ec4" />
              </LinearGradient>
            </Defs>
            <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </Svg>
          <Text style={styles.actionText}>{likes}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onComment} style={styles.actionButton}>
          <Svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2">
            <Path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </Svg>
          <Text style={styles.actionText}>{comments}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onShare} style={styles.actionButton}>
          <Svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2">
            <Path d="M22 2L11 13M22 2L15 22L11 13M11 13L2 9L22 2" />
          </Svg>
          <Text style={styles.actionText}>Share</Text>
        </TouchableOpacity>

        {onBookmark && (
          <TouchableOpacity onPress={onBookmark} style={styles.actionButton}>
            <Svg width="32" height="32" viewBox="0 0 24 24" fill={isBookmarked ? "#ffffff" : "none"} stroke="#ffffff" strokeWidth="2">
              <Path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Text style={styles.actionText}>{isBookmarked ? 'Saved' : 'Save'}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};
