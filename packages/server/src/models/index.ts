/**
 * Model index - exports all Typegoose models and their getModelForClass instances
 */
import { getModelForClass } from '@typegoose/typegoose';

import { UserClass } from './User.js';
import { TeamClass } from './Team.js';
import { ProjectClass } from './Project.js';
import { ApiGroupClass } from './ApiGroup.js';
import { ApiEndpointClass } from './ApiEndpoint.js';
import { SchemaClass } from './Schema.js';
import { EnvironmentClass } from './Environment.js';
import { MockRuleClass } from './MockRule.js';
import { VersionHistoryClass } from './VersionHistory.js';
import { RequestHistoryClass } from './RequestHistory.js';

// Initialize models
export const UserModel = getModelForClass(UserClass);
export const TeamModel = getModelForClass(TeamClass);
export const ProjectModel = getModelForClass(ProjectClass);
export const ApiGroupModel = getModelForClass(ApiGroupClass);
export const ApiEndpointModel = getModelForClass(ApiEndpointClass);
export const SchemaModel = getModelForClass(SchemaClass);
export const EnvironmentModel = getModelForClass(EnvironmentClass);
export const MockRuleModel = getModelForClass(MockRuleClass);
export const VersionHistoryModel = getModelForClass(VersionHistoryClass);
export const RequestHistoryModel = getModelForClass(RequestHistoryClass);

// Re-export classes for type usage
export {
  UserClass,
  TeamClass,
  ProjectClass,
  ApiGroupClass,
  ApiEndpointClass,
  SchemaClass,
  EnvironmentClass,
  MockRuleClass,
  VersionHistoryClass,
  RequestHistoryClass,
};
