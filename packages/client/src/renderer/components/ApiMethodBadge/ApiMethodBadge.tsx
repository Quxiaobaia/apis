/**
 * API Method Badge component - Color-coded HTTP method indicator
 */
import React from 'react';
import { Tag } from 'antd';
import { HTTP_METHOD_COLORS, type HttpMethod } from '@apis/shared';

interface ApiMethodBadgeProps {
  method: HttpMethod;
  style?: React.CSSProperties;
}

const ApiMethodBadge: React.FC<ApiMethodBadgeProps> = ({ method, style }) => {
  const color = HTTP_METHOD_COLORS[method] || '#999';

  return (
    <Tag
      color={color}
      style={{
        fontWeight: 600,
        fontSize: 11,
        minWidth: 56,
        textAlign: 'center',
        borderRadius: 4,
        padding: '0 6px',
        margin: 0,
        ...style,
      }}
    >
      {method}
    </Tag>
  );
};

export default ApiMethodBadge;
