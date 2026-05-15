import React, { useState, useCallback, useEffect } from 'react';
import {
  Text,
  StyleSheet,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
  TextStyle,
  StyleProp,
  View,
} from 'react-native';
import { Fonts } from '../../theme/fonts';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface ExpandableTextProps {
  children: React.ReactNode;
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
  showMoreStyle?: StyleProp<TextStyle>;
  showLessStyle?: StyleProp<TextStyle>;
}

export const ExpandableText: React.FC<ExpandableTextProps> = ({
  children,
  numberOfLines = 1,
  style,
  showMoreStyle,
  showLessStyle,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [shouldShowMore, setShouldShowMore] = useState(false);
  const [measured, setMeasured] = useState(false);
  const [firstLineText, setFirstLineText] = useState('');

  // Reset measurement when content or line limit changes
  useEffect(() => {
    setMeasured(false);
    setShouldShowMore(false);
  }, [children, numberOfLines]);

  const onTextLayoutMeasured = useCallback(
    (e: any) => {
      const lines = e.nativeEvent.lines;
      if (lines.length > numberOfLines) {
        setShouldShowMore(true);
        // Extract the text for all visible lines up to the limit
        const visibleLinesText = lines
          .slice(0, numberOfLines)
          .map((l: any) => l.text)
          .join('');

        if (visibleLinesText) {
          setFirstLineText(visibleLinesText);
        }
      } else {
        setShouldShowMore(false);
      }
      setMeasured(true);
    },
    [numberOfLines],
  );

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  const renderMoreLink = () => (
    <Text onPress={toggleExpand} style={[styles.moreText, showMoreStyle]}>
      {'... more'}
    </Text>
  );

  return (
    <View>
      {/* Hidden text for measurement */}
      {!measured && (
        <View style={styles.hiddenContainer} pointerEvents="none">
          <Text onTextLayout={onTextLayoutMeasured} style={style}>
            {children}
          </Text>
        </View>
      )}

      <Text style={style} numberOfLines={expanded ? undefined : numberOfLines}>
        {expanded ? (
          <>{children}</>
        ) : shouldShowMore ? (
          typeof children === 'string' ? (
            <>
              {/* For plain strings (Text Posts) */}
              {children.slice(0, firstLineText.length - 15)}
              {renderMoreLink()}
            </>
          ) : Array.isArray(children) && typeof children[children.length - 1] === 'string' ? (
            <>
              {/* For Captions: Preserve username elements, truncate the last text piece */}
              {children.slice(0, -1)}
              {(children[children.length - 1] as string).slice(0, Math.max(0, firstLineText.length - 20))}
              {renderMoreLink()}
            </>
          ) : (
            <>
              {/* Fallback for other complex structures */}
              {children}
              {renderMoreLink()}
            </>
          )
        ) : (
          children
        )}
      </Text>

      {expanded && (
        <TouchableOpacity onPress={toggleExpand} style={styles.lessButton}>
          <Text style={[styles.lessText, showLessStyle]}>show less</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  moreText: {
    color: '#777777ff', // Standard blue
    fontWeight: Fonts.weight.semibold,
  },
  lessText: {
    color: '#0095f6',
    fontWeight: Fonts.weight.semibold,
    marginTop: 4,
  },
  lessButton: {
    alignSelf: 'flex-start',
  },
  moreButton: {
    alignSelf: 'flex-start',
    marginTop: -2,
  },
  hiddenContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    opacity: 0,
    zIndex: -1,
  },
});
