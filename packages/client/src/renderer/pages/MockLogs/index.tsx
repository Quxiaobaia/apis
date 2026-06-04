/**
 * Mock Logs page - 查看 Mock 请求日志
 */
import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Table, Typography, Tag, Select, Space, Button,
  DatePicker, Tooltip, Modal, Descriptions,
} from 'antd';
import {
  ReloadOutlined, EyeOutlined, FilterOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { MockLog, GetMockLogsResponse } from '../../services/mock-log';
import mockLogService from '../../services/mock-log';
import { useProjectStore } from '../../stores/project';

const { RangePicker } = DatePicker;

const MockLogsPage: React.FC = () => {
  const { currentProject } = useProjectStore();
  const [logs, setLogs] = useState<MockLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 50,
    total: 0,
  });
  const [matchedFilter, setMatchedFilter] = useState<boolean | undefined>(undefined);
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedLog, setSelectedLog] = useState<MockLog | null>(null);

  const loadLogs = useCallback(async (page = 1, limit = 50) => {
    if (!currentProject) return;

    setLoading(true);
    try {
      const data: GetMockLogsResponse = await mockLogService.getLogs({
        projectId: currentProject._id,
        matched: matchedFilter,
        page,
        limit,
      });
      setLogs(data.items);
      setPagination({
        current: data.page,
        pageSize: data.limit,
        total: data.total,
      });
    } catch (err: any) {
      console.error('Failed to load mock logs:', err);
    } finally {
      setLoading(false);
    }
  }, [currentProject, matchedFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleViewDetail = (log: MockLog) => {
    setSelectedLog(log);
    setDetailVisible(true);
  };

  const getStatusColor = (statusCode: number) => {
    if (statusCode < 300) return 'green';
    if (statusCode < 400) return 'blue';
    if (statusCode < 500) return 'orange';
    return 'red';
  };

  const columns: ColumnsType<MockLog> = [
    {
      title: 'Time',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (val: string) => new Date(val).toLocaleString(),
    },
    {
      title: 'Method',
      dataIndex: 'method',
      key: 'method',
      width: 100,
      render: (method: string) => {
        const colorMap: Record<string, string> = {
          GET: 'green',
          POST: 'blue',
          PUT: 'orange',
          DELETE: 'red',
          PATCH: 'purple',
        };
        return <Tag color={colorMap[method] || 'default'}>{method}</Tag>;
      },
    },
    {
      title: 'Path',
      dataIndex: 'path',
      key: 'path',
      ellipsis: true,
      render: (path: string, record) => (
        <Tooltip title={record.endpoint?.name}>
          <Typography.Text code>{path}</Typography.Text>
        </Tooltip>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'responseStatusCode',
      key: 'responseStatusCode',
      width: 100,
      render: (code: number) => <Tag color={getStatusColor(code)}>{code}</Tag>,
    },
    {
      title: 'Matched',
      dataIndex: 'matched',
      key: 'matched',
      width: 100,
      render: (matched: boolean, record) => (
        <Space>
          <Tag color={matched ? 'green' : 'red'}>
            {matched ? 'Yes' : 'No'}
          </Tag>
          {record.matchedRule && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {record.matchedRule.name}
            </Typography.Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Response Time',
      dataIndex: 'responseTimeMs',
      key: 'responseTimeMs',
      width: 120,
      render: (ms: number) => (
        <Typography.Text type={ms > 1000 ? 'danger' : ms > 500 ? 'warning' : undefined}>
          {ms}ms
        </Typography.Text>
      ),
    },
    {
      title: 'Client IP',
      dataIndex: 'clientIp',
      key: 'clientIp',
      width: 130,
      render: (ip?: string) => ip || '-',
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 80,
      render: (_, record) => (
        <Button
          type="text"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => handleViewDetail(record)}
        />
      ),
    },
  ];

  return (
    <div>
      <Typography.Title level={4} style={{ marginBottom: 24 }}>
        Mock Request Logs
      </Typography.Title>

      <Card style={{ marginBottom: 16 }}>
        <Space size="middle" wrap>
          <div>
            <Typography.Text type="secondary" style={{ marginRight: 8 }}>Filter:</Typography.Text>
            <Select
              value={matchedFilter}
              onChange={setMatchedFilter}
              style={{ width: 150 }}
              options={[
                { value: undefined, label: 'All' },
                { value: true, label: 'Matched' },
                { value: false, label: 'Unmatched' },
              ]}
            />
          </div>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => loadLogs(pagination.current, pagination.pageSize)}
          >
            Refresh
          </Button>
        </Space>
      </Card>

      <Card>
        <Table
          dataSource={logs}
          columns={columns}
          rowKey="_id"
          loading={loading}
          size="small"
          scroll={{ x: 1000 }}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} logs`,
            onChange: (page, pageSize) => loadLogs(page, pageSize),
          }}
          locale={{ emptyText: 'No mock request logs yet' }}
        />
      </Card>

      {/* Detail Modal */}
      <Modal
        title="Mock Request Detail"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={800}
      >
        {selectedLog && (
          <Descriptions column={2} bordered size="small">
            <Descriptions.Item label="Time" span={2}>
              {new Date(selectedLog.createdAt).toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label="Method">
              <Tag>{selectedLog.method}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Status">
              <Tag color={getStatusColor(selectedLog.responseStatusCode)}>
                {selectedLog.responseStatusCode}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Path" span={2}>
              <Typography.Text code>{selectedLog.path}</Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="Matched">
              <Tag color={selectedLog.matched ? 'green' : 'red'}>
                {selectedLog.matched ? 'Yes' : 'No'}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Response Time">
              {selectedLog.responseTimeMs}ms
            </Descriptions.Item>
            {selectedLog.matchedRule && (
              <Descriptions.Item label="Matched Rule" span={2}>
                {selectedLog.matchedRule.name}
              </Descriptions.Item>
            )}
            {selectedLog.matchFailReason && (
              <Descriptions.Item label="Fail Reason" span={2}>
                <Typography.Text type="danger">{selectedLog.matchFailReason}</Typography.Text>
              </Descriptions.Item>
            )}
            <Descriptions.Item label="Client IP" span={2}>
              {selectedLog.clientIp || '-'}
            </Descriptions.Item>

            {selectedLog.requestHeaders && (
              <Descriptions.Item label="Request Headers" span={2}>
                <pre style={{ maxHeight: 200, overflow: 'auto', margin: 0 }}>
                  {JSON.stringify(selectedLog.requestHeaders, null, 2)}
                </pre>
              </Descriptions.Item>
            )}

            {selectedLog.requestBody && (
              <Descriptions.Item label="Request Body" span={2}>
                <pre style={{ maxHeight: 200, overflow: 'auto', margin: 0 }}>
                  {JSON.stringify(selectedLog.requestBody, null, 2)}
                </pre>
              </Descriptions.Item>
            )}

            {selectedLog.responseHeaders && (
              <Descriptions.Item label="Response Headers" span={2}>
                <pre style={{ maxHeight: 200, overflow: 'auto', margin: 0 }}>
                  {JSON.stringify(selectedLog.responseHeaders, null, 2)}
                </pre>
              </Descriptions.Item>
            )}

            {selectedLog.responseBody && (
              <Descriptions.Item label="Response Body" span={2}>
                <pre style={{ maxHeight: 300, overflow: 'auto', margin: 0 }}>
                  {JSON.stringify(selectedLog.responseBody, null, 2)}
                </pre>
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>
    </div>
  );
};

export default MockLogsPage;
