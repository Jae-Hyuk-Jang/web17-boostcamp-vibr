import {
  Controller,
  Post,
  UseGuards,
  HttpCode,
  HttpStatus,
  Body,
  Delete,
  Get,
  Param,
  Query,
  DefaultValuePipe,
  ParseIntPipe,
  UseInterceptors,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { FollowService } from './follow.service';
import { AuthGuard } from 'src/common/guards/auth.guard';
import { UserId } from 'src/common/decorators/user-id.decorator';
import { CreateFollowDto, DeleteFollowDto } from '@repo/dto';
import type {
  CursorPageDto,
  FollowStateResDto,
  UserWithFollowStatusDto,
} from '@repo/dto';
import { AuthOptionalGuard } from 'src/common/guards/auth.optional-guard';
import { FollowStreamLogInterceptor } from 'src/common/interceptors/follow-stream-log.interceptor';
import { respondWithChange } from 'src/common/interceptors/logging.utils';

@Controller('follow')
export class FollowController {
  constructor(private readonly followService: FollowService) {}

  @Post()
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FollowStreamLogInterceptor)
  async createFollow(
    @UserId() userId: string,
    @Body() createFollowDto: CreateFollowDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<FollowStateResDto> {
    return respondWithChange(
      res,
      await this.followService.addFollow(userId, createFollowDto),
    );
  }

  @Delete()
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FollowStreamLogInterceptor)
  async deleteFollow(
    @UserId() userId: string,
    @Body() deleteFollowDto: DeleteFollowDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<FollowStateResDto> {
    return respondWithChange(
      res,
      await this.followService.removeFollow(userId, deleteFollowDto),
    );
  }

  @Get('following/:userId')
  @UseGuards(AuthOptionalGuard)
  async getUserFollowings(
    @Param('userId') targetUserId: string,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('cursor') cursor?: string,
    @UserId() userId?: string,
  ): Promise<CursorPageDto<UserWithFollowStatusDto>> {
    return await this.followService.getFollowings(
      targetUserId,
      limit,
      cursor,
      userId,
    );
  }

  @Get('follower/:userId')
  @UseGuards(AuthOptionalGuard)
  async getUserFollowers(
    @Param('userId') targetUserId: string,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('cursor') cursor?: string,
    @UserId() userId?: string,
  ): Promise<CursorPageDto<UserWithFollowStatusDto>> {
    return await this.followService.getFollowers(
      targetUserId,
      limit,
      cursor,
      userId,
    );
  }
}
