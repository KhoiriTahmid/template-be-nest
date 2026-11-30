import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UserModel } from './users.entity';
import { SequelizeModule } from '@nestjs/sequelize';
import { RoleModel } from '../roles/roles.entity';

@Module({
  imports: [SequelizeModule.forFeature([UserModel, RoleModel])],
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
