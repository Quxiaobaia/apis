/**
 * Model index - exports all Typegoose models and their getModelForClass instances
 */
import { getModelForClass } from '@typegoose/typegoose';

import { UserClass } from './User';
import { TeamClass } from './Team';
import { ProjectClass } from './Project';
import { ApiGroupClass } from './ApiGroup';
import { ApiEndpointClass } from './ApiEndpoint';
import { SchemaClass } from './Schema';
import { EnvironmentClass } from './Environment';
import { MockRuleClass } from './MockRule';
import { VersionHistoryClass } from './VersionHistory';
import { RequestHistoryClass } from './RequestHistory';
import { GlobalVariableClass } from './GlobalVariable';
import { MockRequestLogClass } from './MockRequestLog';
import { TestSuiteClass } from './TestSuite';
import { TestCaseClass } from './TestCase';
import { LogClass } from './Log';
import { FollowClass } from './Follow';
import { DataModelClass } from './DataModel';

// New YApi-aligned models
import { AvatarClass } from './Avatar';
import { GroupClass } from './Group';
import { InterfaceCaseClass } from './InterfaceCase';
import { InterfaceCatClass } from './InterfaceCat';
import { InterfaceColClass } from './InterfaceCol';
import { StorageClass } from './Storage';
import { TokenClass } from './Token';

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
export const GlobalVariableModel = getModelForClass(GlobalVariableClass);
export const MockRequestLogModel = getModelForClass(MockRequestLogClass);
export const TestSuiteModel = getModelForClass(TestSuiteClass);
export const TestCaseModel = getModelForClass(TestCaseClass);
export const LogModel = getModelForClass(LogClass);
export const FollowModel = getModelForClass(FollowClass);
export const DataModelModel = getModelForClass(DataModelClass);

// New YApi-aligned models
export const AvatarModel = getModelForClass(AvatarClass);
export const GroupModel = getModelForClass(GroupClass);
export const InterfaceCaseModel = getModelForClass(InterfaceCaseClass);
export const InterfaceCatModel = getModelForClass(InterfaceCatClass);
export const InterfaceColModel = getModelForClass(InterfaceColClass);
export const StorageModel = getModelForClass(StorageClass);
export const TokenModel = getModelForClass(TokenClass);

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
  GlobalVariableClass,
  MockRequestLogClass,
  TestSuiteClass,
  TestCaseClass,
  LogClass,
  FollowClass,
  DataModelClass,
  // New YApi-aligned
  AvatarClass,
  GroupClass,
  InterfaceCaseClass,
  InterfaceCatClass,
  InterfaceColClass,
  StorageClass,
  TokenClass,
};
