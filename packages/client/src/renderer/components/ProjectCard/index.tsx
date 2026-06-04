/**
 * ProjectCard - YApi style project card with icon, color, name and follow button
 */
import React, { useState } from 'react';
import { Card, Tooltip, message } from 'antd';
import { StarOutlined, StarFilled, CopyOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { CSSProperties } from 'react';

// YApi project color palette
const PROJECT_COLORS: Record<string, string> = {
  blue: '#2395f1',
  green: '#52c41a',
  red: '#f5222d',
  orange: '#fa8c16',
  purple: '#722ed1',
  cyan: '#13c2c2',
  lime: '#a0d911',
  gold: '#faad14',
  pink: '#eb2f96',
  grey: '#8c8c8c',
};

const PROJECT_ICONS: Record<string, string> = {
  'star-o': '⭐',
  'project': '📁',
  'solution': '🔧',
  'api': '⚡',
  'team': '👥',
};

interface ProjectCardProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    icon?: string;
    color?: string;
    follow?: boolean;
    projectid?: string;
    projectname?: string;
  };
  inFollowPage?: boolean;
  onFollowToggle?: (projectId: string, follow: boolean) => void;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project, inFollowPage, onFollowToggle }) => {
  const navigate = useNavigate();
  const [isHovering, setIsHovering] = useState(false);
  const projectId = project.projectid || project._id;
  const projectName = project.name || project.projectname || '未命名项目';
  const icon = project.icon || 'star-o';
  const color = project.color || 'blue';
  const isFollowed = project.follow || inFollowPage || false;

  const bgColor = PROJECT_COLORS[color] || PROJECT_COLORS.blue;

  const handleToggleFollow = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onFollowToggle) {
      onFollowToggle(projectId, !isFollowed);
    }
  };

  const containerStyle: CSSProperties = {
    display: 'inline-block',
    position: 'relative',
    width: 180,
    height: 140,
    margin: '0 16px 16px 0',
    cursor: 'pointer',
    verticalAlign: 'top',
  };

  const cardStyle: CSSProperties = {
    width: '100%',
    height: '100%',
    textAlign: 'center',
    borderRadius: 8,
    transition: 'box-shadow 0.3s',
    overflow: 'hidden',
  };

  const iconWrapStyle: CSSProperties = {
    width: 48,
    height: 48,
    lineHeight: '48px',
    borderRadius: '50%',
    backgroundColor: bgColor,
    color: '#fff',
    fontSize: 20,
    margin: '16px auto 8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  const titleStyle: CSSProperties = {
    fontSize: 13,
    fontWeight: 500,
    color: '#262626',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    padding: '0 8px',
    margin: 0,
  };

  const starBtnStyle: CSSProperties = {
    position: 'absolute',
    top: -4,
    right: -4,
    zIndex: 1,
    width: 40,
    height: 40,
    lineHeight: '40px',
    textAlign: 'center',
    cursor: 'pointer',
  };

  return (
    <div
      style={containerStyle}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <Card
        bordered={false}
        style={cardStyle}
        hoverable
        onClick={() => navigate(`/projects/${projectId}`)}
        bodyStyle={{ padding: 0, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
      >
        <div style={iconWrapStyle}>
          {PROJECT_ICONS[icon] || '📁'}
        </div>
        <h4 style={titleStyle} title={projectName}>
          {projectName}
        </h4>
        {isHovering && project.description && (
          <Tooltip title={project.description}>
            <p style={{ fontSize: 11, color: '#8c8c8c', margin: '4px 8px 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {project.description}
            </p>
          </Tooltip>
        )}
      </Card>

      <div style={starBtnStyle} onClick={handleToggleFollow}>
        <Tooltip title={isFollowed ? '取消关注' : '添加关注'}>
          {isFollowed ? (
            <StarFilled style={{ color: '#faad14', fontSize: 16 }} />
          ) : (
            <StarOutlined style={{ color: '#bbb', fontSize: 16 }} />
          )}
        </Tooltip>
      </div>
    </div>
  );
};

export default ProjectCard;
